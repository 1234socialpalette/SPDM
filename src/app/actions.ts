"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";

const s = (f: FormData, k: string) => {
  const v = f.get(k);
  return v === null || String(v).trim() === "" ? null : String(v).trim();
};
const n = (f: FormData, k: string) => {
  const v = s(f, k);
  return v === null ? null : Number(v.replace(/[₹,\s]/g, ""));
};

// Only fields present in the form are written, so quick-edit forms never wipe other columns.
function pick(f: FormData, text: string[], nums: string[] = []) {
  const row: Record<string, unknown> = {};
  text.forEach((k) => { if (f.has(k)) row[k] = s(f, k); });
  nums.forEach((k) => { if (f.has(k)) row[k] = n(f, k); });
  return row;
}

function done(...paths: string[]) {
  ["/", ...paths].forEach((p) => revalidatePath(p));
}

async function db() {
  return createClient();
}

// ---------- AI team ----------
export async function toggleAgent(f: FormData) {
  const sb = await db();
  await sb.from("agents").update({ enabled: s(f, "enabled") === "true" }).eq("id", s(f, "id")!);
  done("/agents");
}

export async function runAgentNow(f: FormData) {
  const sb = await db();
  await sb.from("agent_jobs").insert({ agent_id: s(f, "id"), kind: "run_now", instruction: "Run now (requested from app)" });
  done("/agents");
}

export async function requestSchedule(f: FormData) {
  const sb = await db();
  const id = s(f, "id")!;
  const want = s(f, "want") === "unschedule" ? "unschedule" : "schedule";
  await sb.from("agent_jobs").insert({
    agent_id: id,
    kind: want,
    instruction: want === "schedule" ? `Create the scheduled task for this agent (${s(f, "schedule_text") ?? ""})` : "Pause/remove this agent's scheduled task",
  });
  await sb.from("agents").update({ schedule_status: want === "schedule" ? "requested" : "paused" }).eq("id", id);
  done("/agents");
}

export async function giveAgentTask(f: FormData) {
  const sb = await db();
  const instruction = s(f, "instruction");
  if (!instruction) return;
  await sb.from("agent_jobs").insert({
    agent_id: s(f, "agent_id"),
    kind: "task",
    instruction,
    related_type: s(f, "related_type"),
    related_id: n(f, "related_id"),
  });
  done("/agents", "/sales");
}

export async function cancelJob(f: FormData) {
  const sb = await db();
  await sb.from("agent_jobs").update({ status: "cancelled" }).eq("id", n(f, "id")!).eq("status", "queued");
  done("/agents");
}

// ---------- Approvals ----------
export async function decideApproval(f: FormData) {
  const sb = await db();
  await sb
    .from("approvals")
    .update({ status: s(f, "decision"), decision_note: s(f, "note"), decided_at: new Date().toISOString() })
    .eq("id", n(f, "id")!);
  done("/approvals");
}

// ---------- Leads ----------
export async function saveLead(f: FormData) {
  const sb = await db();
  const id = n(f, "id");
  const remark = s(f, "new_remark");
  const row = pick(
    f,
    ["name", "business", "phone", "email", "service", "source", "level", "stage", "industry", "city", "next_follow_up", "next_action"],
    ["deal_value"]
  );

  if (id) {
    if (remark) {
      const { data: cur } = await sb.from("leads").select("latest_remark, old_remarks").eq("id", id).single();
      const stamp = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" });
      row.old_remarks = [cur?.latest_remark, cur?.old_remarks].filter(Boolean).join(" | ") || null;
      row.latest_remark = `${stamp}: ${remark}`;
      row.last_contact = todayISO();
    }
    if (row.stage === "Closed Won" || row.stage === "Lost" || row.stage === "Junk") row.closed_date = todayISO();
    await sb.from("leads").update(row).eq("id", id);
  } else {
    if (remark) row.latest_remark = remark;
    row.next_follow_up = row.next_follow_up ?? todayISO();
    row.next_action = row.next_action ?? "Day 1 call";
    await sb.from("leads").insert(row);
  }
  done("/sales");
}

// ---------- Clients ----------
export async function saveClient(f: FormData) {
  const sb = await db();
  const id = n(f, "id");
  const row = {
    name: s(f, "name")!,
    type: s(f, "type") ?? "Client",
    status: s(f, "status") ?? "Active",
    services: (s(f, "services") ?? "").split(",").map((x) => x.trim()).filter(Boolean),
    billing: s(f, "billing"),
    fee: n(f, "fee"),
    contact: s(f, "contact"),
    phone: s(f, "phone"),
    next_step: s(f, "next_step"),
    main_link: s(f, "main_link"),
    notes: s(f, "notes"),
  };
  if (id) await sb.from("clients").update(row).eq("id", id);
  else await sb.from("clients").insert(row);
  done("/clients");
}

// ---------- Tasks ----------
export async function saveTask(f: FormData) {
  const sb = await db();
  const id = n(f, "id");
  const status = s(f, "status");
  const row = pick(f, ["title", "service", "status", "assignee", "deadline", "notes"], ["client_id", "priority", "est_hours"]);
  if (!id) {
    row.status = row.status ?? "To Do";
    row.assignee = row.assignee ?? "Shivamm";
    row.priority = row.priority ?? 2;
  }
  if (status === "Done") row.done_on = todayISO();
  if (id) await sb.from("tasks").update(row).eq("id", id);
  else await sb.from("tasks").insert(row);
  done("/clients");
}

export async function setTaskStatus(f: FormData) {
  const sb = await db();
  const status = s(f, "status")!;
  await sb
    .from("tasks")
    .update({ status, done_on: status === "Done" ? todayISO() : null })
    .eq("id", n(f, "id")!);
  done("/clients");
}

// ---------- Money ----------
export async function savePayment(f: FormData) {
  const sb = await db();
  const id = n(f, "id");
  const row = {
    client_id: n(f, "client_id"),
    service: s(f, "service"),
    details: s(f, "details"),
    amount_due: n(f, "amount_due") ?? 0,
    due_date: s(f, "due_date"),
    notes: s(f, "notes"),
  };
  if (id) await sb.from("payments").update(row).eq("id", id);
  else await sb.from("payments").insert(row);
  done("/money");
}

export async function receivePayment(f: FormData) {
  const sb = await db();
  const id = n(f, "id")!;
  const amount = n(f, "amount") ?? 0;
  const { data: cur } = await sb.from("payments").select("received").eq("id", id).single();
  await sb
    .from("payments")
    .update({ received: Number(cur?.received ?? 0) + amount, received_on: todayISO(), mode: s(f, "mode") })
    .eq("id", id);
  done("/money");
}

export async function addExpense(f: FormData) {
  const sb = await db();
  await sb.from("expenses").insert({
    spent_on: s(f, "spent_on") ?? todayISO(),
    category: s(f, "category") ?? "Other",
    description: s(f, "description"),
    amount: n(f, "amount") ?? 0,
    mode: s(f, "mode"),
  });
  done("/money");
}

// ---------- Content ----------
export async function saveContent(f: FormData) {
  const sb = await db();
  const id = n(f, "id");
  const row = pick(f, ["publish_on", "format", "title", "style", "industry", "cta", "status", "post_link"], ["reach", "enquiries"]);
  if (id) await sb.from("content").update(row).eq("id", id);
  else await sb.from("content").insert(row);
  done("/content");
}
