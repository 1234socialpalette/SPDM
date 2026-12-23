import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Badge, levelTone } from "@/components/ui";
import { OPEN_STAGES, addDaysISO, d, inr, todayISO } from "@/lib/format";
import { setTaskStatus } from "@/app/actions";
import { bankPosition } from "@/lib/bank";

type Dept = "Sales" | "Marketing" | "Operations" | "Finance";
const DEPTS: { key: Dept; icon: string; empty: string }[] = [
  { key: "Sales", icon: "☎", empty: "No calls or sales tasks today." },
  { key: "Marketing", icon: "📣", empty: "Nothing for marketing today." },
  { key: "Operations", icon: "🛠", empty: "No client work due today." },
  { key: "Finance", icon: "₹", empty: "No money to collect or pay today." },
];
const INTERNAL = ["Social Palette", "SPC (Shivamm Palve Consultation)"];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function deptOf(t: any): Dept {
  if (t.service === "Sales") return "Sales";
  if (t.service === "Finance") return "Finance";
  const client = t.clients?.name as string | undefined;
  if (client && INTERNAL.includes(client)) return "Marketing";
  return "Operations";
}

export default async function TodayByDept() {
  const sb = await createClient();
  const today = todayISO();
  const [tasks, leads, pays, content] = await Promise.all([
    sb.from("tasks").select("id, title, service, priority, deadline, assignee, clients(name)").neq("status", "Done").lte("deadline", today).order("priority").order("deadline"),
    sb.from("leads").select("id, code, name, business, stage, level, next_action, deal_value, next_follow_up").in("stage", OPEN_STAGES as unknown as string[]).lte("next_follow_up", today).order("deal_value", { ascending: false, nullsFirst: false }),
    sb.from("v_payments").select("*").neq("status", "Paid").lte("due_date", addDaysISO(today, 3)).order("due_date"),
    sb.from("content").select("id, format, title, status").eq("publish_on", today).neq("status", "Posted"),
  ]);

  const bank = await bankPosition(sb);
  const byDept = new Map<Dept, NonNullable<typeof tasks.data>>();
  (tasks.data ?? []).forEach((t) => {
    const k = deptOf(t);
    byDept.set(k, [...(byDept.get(k) ?? []), t]);
  });

  const count = (k: Dept) =>
    (byDept.get(k)?.length ?? 0) +
    (k === "Sales" ? leads.data?.length ?? 0 : 0) +
    (k === "Marketing" ? content.data?.length ?? 0 : 0) +
    (k === "Finance" ? pays.data?.length ?? 0 : 0);
  const total = DEPTS.reduce((s, x) => s + count(x.key), 0);

  return (
    <section className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold">Today, department wise</h2>
        <span className="text-xs text-[var(--color-muted)]">{total} things · tick ☐ when done</span>
      </div>
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3">
        {DEPTS.map(({ key, icon, empty }) => {
          const list = byDept.get(key) ?? [];
          return (
            <div key={key} className="rounded-lg bg-[var(--color-panel2)] p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm font-medium">{icon} {key}</div>
                <Badge tone={count(key) ? "gold" : "green"}>{count(key)}</Badge>
              </div>
              {key === "Finance" && bank && (
                <Link href="/money" className={`block text-xs mb-2 ${bank.free < 0 ? "text-red-300" : bank.free < 25000 ? "text-[var(--color-gold)]" : "text-emerald-300"}`}>
                  Bank {inr(bank.now)} · free to spend {inr(bank.free)}
                </Link>
              )}
              <ul className="space-y-2 text-sm">
                {list.map((t) => (
                  <li key={`t${t.id}`} className="flex gap-2">
                    <form action={setTaskStatus}>
                      <input type="hidden" name="id" value={t.id} />
                      <input type="hidden" name="status" value="Done" />
                      <button title="Mark done" className="mt-0.5 h-4 w-4 rounded border border-[var(--color-line)] hover:border-emerald-400" />
                    </form>
                    <div className="min-w-0">
                      <div className="leading-snug">{t.title}</div>
                      <div className="text-xs text-[var(--color-muted)]">
                        {(t.clients as { name?: string } | null)?.name ?? "Internal"}
                        {t.deadline && t.deadline < today && <span className="text-red-300"> · late since {d(t.deadline)}</span>}
                      </div>
                    </div>
                  </li>
                ))}
                {key === "Sales" && (leads.data ?? []).map((l) => (
                  <li key={`l${l.id}`}>
                    <Link href={`/sales?view=all&edit=${l.id}`} className="block hover:text-white">
                      <div className="flex items-center gap-2"><span className="truncate">☎ {l.business || l.name}</span><Badge tone={levelTone(l.level)}>{l.level ?? "-"}</Badge></div>
                      <div className="text-xs text-[var(--color-muted)] truncate">{l.stage}{l.deal_value ? ` · ${inr(l.deal_value)}` : ""} · {l.next_action ?? "follow up"}</div>
                    </Link>
                  </li>
                ))}
                {key === "Marketing" && (content.data ?? []).map((c) => (
                  <li key={`c${c.id}`}>
                    <Link href="/content" className="block hover:text-white">▶ {c.format}: {c.title}<div className="text-xs text-[var(--color-muted)]">{c.status}</div></Link>
                  </li>
                ))}
                {key === "Finance" && (pays.data ?? []).map((p) => (
                  <li key={`p${p.id}`}>
                    <Link href="/money" className="block hover:text-white">
                      ₹ Collect {inr(p.balance)} · {p.client_name}
                      <div className={`text-xs ${p.status === "Overdue" ? "text-red-300" : "text-[var(--color-muted)]"}`}>{p.status} · due {d(p.due_date)}</div>
                    </Link>
                  </li>
                ))}
                {count(key) === 0 && <li className="text-xs text-[var(--color-muted)]">{empty}</li>}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
