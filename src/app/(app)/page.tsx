import Link from "next/link";
import TodayByDept from "@/components/TodayByDept";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead, Section, Stat, levelTone, runTone } from "@/components/ui";
import { MONTHLY_TARGET, OPEN_STAGES, addDaysISO, ago, d, inr, monthStartISO, todayISO } from "@/lib/format";
import { approveApproval, decideApproval, rejectApproval, setTaskStatus } from "../actions";

export default async function CommandCenter() {
  const sb = await createClient();
  const today = todayISO();
  const dayStart = new Date(today + "T00:00:00+05:30").toISOString();

  const [agents, runsToday, approvals, followUps, openTasks, doneTasks, pays, monthPays, contentToday, jobs] = await Promise.all([
    sb.from("agents").select("*").order("sort"),
    sb.from("agent_runs").select("*").gte("started_at", dayStart).order("started_at", { ascending: false }),
    sb.from("approvals").select("*").eq("status", "pending").order("created_at", { ascending: false }).limit(5),
    sb.from("leads").select("*").in("stage", OPEN_STAGES as unknown as string[]).lte("next_follow_up", today).order("priority_score", { ascending: false, nullsFirst: false }).limit(8),
    sb.from("tasks").select("*, clients(name)").neq("status", "Done").lte("deadline", addDaysISO(today, 2)).order("priority").order("deadline").limit(10),
    sb.from("tasks").select("*, clients(name)").eq("done_on", today),
    sb.from("v_payments").select("*").neq("status", "Paid").order("due_date"),
    sb.from("payments").select("received, received_on").gte("received_on", monthStartISO()),
    sb.from("content").select("*").eq("publish_on", today),
    sb.from("agent_jobs").select("*").in("status", ["queued", "running"]),
  ]);
  const { count: lateCount } = await sb.from("tasks").select("id", { count: "exact", head: true }).neq("status", "Done").lt("deadline", today);

  const lastRun = new Map<string, { status: string; summary: string | null; started_at: string }>();
  // latest run per agent (any day) for the strip
  const { data: recentRuns } = await sb.from("agent_runs").select("agent_id,status,summary,started_at").order("started_at", { ascending: false }).limit(200);
  recentRuns?.forEach((r) => { if (!lastRun.has(r.agent_id)) lastRun.set(r.agent_id, r); });

  const collected = (monthPays.data ?? []).reduce((a, p) => a + Number(p.received || 0), 0);
  const overdue = (pays.data ?? []).filter((p) => p.status === "Overdue");
  const dueWeek = (pays.data ?? []).filter((p) => p.status === "Due this week");
  const overdueAmt = overdue.reduce((a, p) => a + Number(p.balance || 0), 0);
  const dueWeekAmt = dueWeek.reduce((a, p) => a + Number(p.balance || 0), 0);
  const lateTasks = lateCount ?? 0;
  const pct = Math.min(100, Math.round((collected / MONTHLY_TARGET) * 100));

  const greeting = new Date().toLocaleString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" });

  return (
    <div className="space-y-5">
      <PageHead title="Good day, Shivamm" sub={greeting} />

      <TodayByDept />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="card p-4 col-span-2">
          <div className="text-xs text-[var(--color-muted)]">Collected this month</div>
          <div className="text-2xl font-semibold mt-1">{inr(collected)} <span className="text-sm text-[var(--color-muted)]">/ {inr(MONTHLY_TARGET)}</span></div>
          <div className="h-2 rounded-full bg-[var(--color-panel2)] mt-3 overflow-hidden">
            <div className="h-full bg-[var(--color-gold)]" style={{ width: `${pct}%` }} />
          </div>
          <div className="text-xs text-[var(--color-muted)] mt-1">{pct}% of target</div>
        </div>
        <Stat label="Overdue money" value={inr(overdueAmt)} hint={`${overdue.length} payments`} tone={overdueAmt ? "bad" : "good"} />
        <Stat label="Follow-ups due" value={String(followUps.data?.length ?? 0)} hint="today or earlier" tone={followUps.data?.length ? "warn" : "good"} />
        <Stat label="Late client tasks" value={String(lateTasks)} hint={`Due this week ${inr(dueWeekAmt)} to collect`} tone={lateTasks ? "bad" : "good"} />
      </div>

      <Section title="AI Team — live" href="/agents" right={jobs.data?.length ? <Badge tone="violet">{jobs.data.length} job(s) queued</Badge> : null}>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
          {(agents.data ?? []).filter((a) => a.id !== "dispatcher").map((a) => {
            const r = lastRun.get(a.id);
            return (
              <div key={a.id} className="rounded-lg bg-[var(--color-panel2)] p-3 flex gap-3">
                <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${!a.enabled ? "bg-white/20" : r?.status === "failed" ? "bg-red-400" : r ? "bg-emerald-400" : "bg-white/40"}`} />
                <div className="min-w-0">
                  <div className="text-sm font-medium flex items-center gap-2">{a.name} {!a.enabled && <Badge>Off</Badge>}</div>
                  <div className="text-xs text-[var(--color-muted)] truncate">{r ? `${ago(r.started_at)} · ${r.summary ?? r.status}` : a.schedule_text}</div>
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      <div className="grid lg:grid-cols-2 gap-5">
        <Section title={`🙋 Needs your yes (${approvals.data?.length ?? 0})`} href="/approvals">
          {approvals.data?.length ? (
            <ul className="space-y-2">
              {approvals.data.map((ap) => (
                <li key={ap.id} className="rounded-lg bg-[var(--color-panel2)] p-3">
                  <div className="text-sm font-medium">{ap.title}</div>
                  {ap.details && <div className="text-xs text-[var(--color-muted)] mt-1 line-clamp-2">{ap.details}</div>}
                  <form action={decideApproval} className="flex gap-2 mt-2">
                    <input type="hidden" name="id" value={ap.id} />
                    <button formAction={approveApproval} className="btn">Approve</button>
                    <button formAction={rejectApproval} className="btn-ghost">Reject</button>
                  </form>
                </li>
              ))}
            </ul>
          ) : <Empty>Nothing waiting. Agents are working within your rules.</Empty>}
        </Section>

        <Section title="⏳ In progress / due now" href="/clients">
          {openTasks.data?.length ? (
            <ul className="divide-y divide-[var(--color-line)]">
              {openTasks.data.map((t) => (
                <li key={t.id} className="py-2 flex items-start gap-3">
                  <form action={setTaskStatus}>
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="status" value="Done" />
                    <button title="Mark done" className="mt-0.5 h-4 w-4 rounded border border-[var(--color-line)] hover:border-emerald-400" />
                  </form>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm">{t.title}</div>
                    <div className="text-xs text-[var(--color-muted)]">{(t.clients as { name?: string } | null)?.name ?? "Internal"} · {t.assignee} · {t.status}</div>
                  </div>
                  <Badge tone={t.deadline && t.deadline < today ? "red" : t.deadline === today ? "gold" : "gray"}>{d(t.deadline)}</Badge>
                </li>
              ))}
            </ul>
          ) : <Empty>No client work due in the next 2 days.</Empty>}
        </Section>

        <Section title="☎ Follow-ups due" href="/sales">
          {followUps.data?.length ? (
            <ul className="divide-y divide-[var(--color-line)]">
              {followUps.data.map((l) => (
                <li key={l.id} className="py-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Link href={`/sales?edit=${l.id}`} className="font-medium hover:underline">{l.name}</Link>
                    <span className="text-[var(--color-muted)]">{l.business}</span>
                    <span className="ml-auto flex gap-1"><Badge tone={levelTone(l.level)}>{l.level ?? "—"}</Badge><Badge>{l.stage}</Badge></span>
                  </div>
                  <div className="text-xs text-[var(--color-muted)] mt-0.5 line-clamp-1">{l.next_action ?? l.latest_remark}</div>
                </li>
              ))}
            </ul>
          ) : <Empty>No follow-ups due. 🎯</Empty>}
        </Section>

        <Section title="✅ Done today">
          {(runsToday.data?.length || doneTasks.data?.length || contentToday.data?.some((c) => c.status === "Posted")) ? (
            <ul className="space-y-2 text-sm">
              {doneTasks.data?.map((t) => (
                <li key={"t" + t.id} className="flex gap-2"><Badge tone="green">Task</Badge><span>{t.title} <span className="text-[var(--color-muted)]">· {(t.clients as { name?: string } | null)?.name ?? "Internal"}</span></span></li>
              ))}
              {contentToday.data?.filter((c) => c.status === "Posted").map((c) => (
                <li key={"c" + c.id} className="flex gap-2"><Badge tone="violet">Posted</Badge><span>{c.title}</span></li>
              ))}
              {runsToday.data?.map((r) => (
                <li key={"r" + r.id} className="flex gap-2">
                  <Badge tone={runTone(r.status)}>{agents.data?.find((a) => a.id === r.agent_id)?.name ?? r.agent_id}</Badge>
                  <span className="text-[var(--color-muted)]">{r.summary}</span>
                </li>
              ))}
            </ul>
          ) : <Empty>Nothing logged yet today.</Empty>}
        </Section>
      </div>

      <Section title="▶ Today's content" href="/content">
        {contentToday.data?.length ? (
          <div className="flex flex-wrap gap-2">
            {contentToday.data.map((c) => (
              <div key={c.id} className="rounded-lg bg-[var(--color-panel2)] px-3 py-2 text-sm">
                <span className="text-[var(--color-muted)] mr-2">{c.format}</span>{c.title} <Badge tone={c.status === "Posted" ? "green" : "gray"}>{c.status}</Badge>
              </div>
            ))}
          </div>
        ) : <Empty>No content planned for today.</Empty>}
      </Section>
    </div>
  );
}
