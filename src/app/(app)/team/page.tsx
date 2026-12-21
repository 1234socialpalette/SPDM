import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead, Section, Stat } from "@/components/ui";
import { addDaysISO, ago, todayISO } from "@/lib/format";

// Minutes Shivamm would have spent doing one item by hand. Used for "time saved".
const MIN_PER_ITEM: Record<string, number> = {
  "ceo-brief": 20, "sales-followup": 8, "cold-outreach": 6, proposal: 60, "content-engine": 25,
  "meta-ads": 15, "ops-client": 10, "evening-wrap": 15, "ceo-review": 45, growth: 60, dispatcher: 5,
};

type Health = { label: string; tone: string; why: string };

function hours(min: number) {
  return min >= 60 ? `${Math.round(min / 6) / 10} hrs` : `${Math.round(min)} min`;
}

export default async function TeamPage() {
  const sb = await createClient();
  const today = todayISO();
  const dow = (new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7;
  const weekStart = addDaysISO(today, -dow);
  const since30 = addDaysISO(today, -30);

  const [agents, runs, approvals, tasks] = await Promise.all([
    sb.from("agents").select("*").order("sort"),
    sb.from("agent_runs").select("agent_id, started_at, status, items_done, summary").gte("started_at", since30).order("started_at", { ascending: false }),
    sb.from("approvals").select("agent_id, status, created_at").gte("created_at", since30),
    sb.from("tasks").select("assignee, status, deadline, done_on, est_hours, title"),
  ]);

  // ---------- AI employees ----------
  const ai = (agents.data ?? []).filter((a) => a.id !== "dispatcher").map((a) => {
    const r = (runs.data ?? []).filter((x) => x.agent_id === a.id);
    const rWeek = r.filter((x) => x.started_at.slice(0, 10) >= weekStart);
    const items = rWeek.reduce((s, x) => s + (x.items_done ?? 0), 0);
    const failed = rWeek.filter((x) => x.status === "failed").length;
    const ap = (approvals.data ?? []).filter((x) => x.agent_id === a.id);
    const decided = ap.filter((x) => x.status !== "pending");
    const approved = decided.filter((x) => x.status === "approved" || x.status === "done").length;
    const pending = ap.length - decided.length;
    const rate = decided.length ? Math.round((approved / decided.length) * 100) : null;
    const saved = items * (MIN_PER_ITEM[a.id] ?? 10);
    const last = r[0];
    const daysQuiet = last ? (Date.now() - new Date(last.started_at).getTime()) / 864e5 : Infinity;

    let h: Health;
    if (!a.enabled) h = { label: "Off", tone: "gray", why: "Not started yet." };
    else if (failed > 0) h = { label: "Needs fixing", tone: "red", why: `${failed} failed run${failed > 1 ? "s" : ""} this week.` };
    else if (rate !== null && decided.length >= 5 && rate < 70) h = { label: "Needs coaching", tone: "gold", why: `You approve only ${rate}% of its drafts — its SOP needs work.` };
    else if (daysQuiet > 2) h = { label: "Idle", tone: "gold", why: last ? `No work since ${ago(last.started_at)}.` : "Turned on but has never run — is it scheduled?" };
    else h = { label: "Working", tone: "green", why: last?.summary ?? "On track." };

    return { a, runsWeek: rWeek.length, items, failed, rate, decided: decided.length, pending, saved, last, h };
  });
  const aiItems = ai.reduce((s, x) => s + x.items, 0);
  const aiSaved = ai.reduce((s, x) => s + x.saved, 0);
  const aiOn = ai.filter((x) => x.a.enabled).length;
  const aiPending = ai.reduce((s, x) => s + x.pending, 0);

  // ---------- Human team (from tasks) ----------
  const people = new Map<string, { open: number; late: number; doneWeek: number; doneMonth: number; onTime: number; withDeadline: number; openHours: number; oldestLate?: string }>();
  for (const t of tasks.data ?? []) {
    const p = people.get(t.assignee) ?? { open: 0, late: 0, doneWeek: 0, doneMonth: 0, onTime: 0, withDeadline: 0, openHours: 0 };
    if (t.status !== "Done") {
      p.open++;
      p.openHours += Number(t.est_hours ?? 0);
      if (t.deadline && t.deadline < today) {
        p.late++;
        if (!p.oldestLate || t.deadline < p.oldestLate) p.oldestLate = t.deadline;
      }
    } else if (t.done_on) {
      if (t.done_on >= weekStart) p.doneWeek++;
      if (t.done_on >= since30) {
        p.doneMonth++;
        if (t.deadline) {
          p.withDeadline++;
          if (t.done_on <= t.deadline) p.onTime++;
        }
      }
    }
    people.set(t.assignee, p);
  }
  const humans = [...people.entries()].sort((x, y) => y[1].open - x[1].open);
  const totalOpen = humans.reduce((s, [, p]) => s + p.open, 0);
  const totalLate = humans.reduce((s, [, p]) => s + p.late, 0);

  // ---------- Insights: the same numbers seen from different angles ----------
  const insights: { who: string; text: string }[] = [];
  const top = humans[0];
  if (top && totalOpen > 0 && top[1].open / totalOpen >= 0.7)
    insights.push({ who: "As CEO", text: `${top[0]} holds ${top[1].open} of ${totalOpen} open tasks (${Math.round((top[1].open / totalOpen) * 100)}%). Everything waits on one person — hand repeatable work to an agent or a freelancer first.` });
  if (totalLate > 0)
    insights.push({ who: "As the client", text: `${totalLate} client task${totalLate > 1 ? "s are" : " is"} past deadline. Clients notice late work before they notice good work — clear these before anything new.` });
  if (aiOn === 0)
    insights.push({ who: "As the AI team", text: "No agent is on yet, so this page has no AI numbers. Start one agent (CEO Morning Brief), watch its approval rate for a week, then add the next." });
  if (aiPending > 0)
    insights.push({ who: "As the bottleneck", text: `${aiPending} draft${aiPending > 1 ? "s wait" : " waits"} for your yes. Agents are only as fast as your approvals — clear them once in the morning and once in the evening.` });
  const weak = ai.filter((x) => x.rate !== null && x.decided >= 5 && x.rate < 70);
  if (weak.length)
    insights.push({ who: "As a manager", text: `${weak.map((x) => x.a.name).join(", ")} ${weak.length > 1 ? "get" : "gets"} rejected often. Read the last few rejections and add the rule to its SOP — same as training a new hire.` });
  const ownHours = humans.find(([n]) => n === "Shivamm")?.[1].openHours ?? 0;
  if (ownHours > 0)
    insights.push({ who: "As your calendar", text: `Your own open tasks add up to about ${Math.round(ownHours)} hours of work.` });

  return (
    <div className="space-y-5">
      <PageHead title="Team" sub="Who is doing what, and how well — AI agents and people in one place." />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="AI work this week" value={`${aiItems} items`} hint={`${aiOn} of ${ai.length} agents on`} />
        <Stat label="Your time saved (week)" value={hours(aiSaved)} hint="estimate per item" tone={aiSaved > 0 ? "good" : undefined} />
        <Stat label="Open tasks (people)" value={String(totalOpen)} hint={`${humans.length} people`} />
        <Stat label="Late tasks" value={String(totalLate)} tone={totalLate ? "bad" : "good"} hint="past deadline" />
      </div>

      {insights.length > 0 && (
        <Section title="What the numbers say">
          <ul className="space-y-2 text-sm">
            {insights.map((i, k) => (
              <li key={k} className="flex gap-3">
                <span className="w-32 shrink-0 text-[var(--color-muted)]">{i.who}</span>
                <span>{i.text}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="AI employees" href="/agents">
        <div className="grid lg:grid-cols-2 gap-3">
          {ai.map((x) => (
            <div key={x.a.id} className="rounded-lg border border-[var(--color-line)] p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-medium">{x.a.name}</div>
                  <div className="text-xs text-[var(--color-muted)]">{x.a.department} · {x.last ? `last work ${ago(x.last.started_at)}` : "no work yet"}</div>
                </div>
                <Badge tone={x.h.tone}>{x.h.label}</Badge>
              </div>
              {x.a.enabled || x.runsWeek > 0 ? (
                <>
                  <div className="grid grid-cols-2 gap-1 mt-3 text-sm">
                    <div><span className="text-[var(--color-muted)]">Done (week):</span> {x.items}</div>
                    <div><span className="text-[var(--color-muted)]">You approved:</span> {x.rate === null ? "—" : `${x.rate}% of ${x.decided}`}</div>
                    <div><span className="text-[var(--color-muted)]">Runs:</span> {x.runsWeek}{x.failed ? ` (${x.failed} failed)` : ""}</div>
                    <div><span className="text-[var(--color-muted)]">Saved:</span> {hours(x.saved)}</div>
                  </div>
                  {x.rate !== null && (
                    <div className="h-1.5 rounded bg-[var(--color-panel2)] mt-3">
                      <div className="h-1.5 rounded" style={{ width: `${x.rate}%`, background: x.rate >= 85 ? "#22c55e" : x.rate >= 70 ? "#eab308" : "#ef4444" }} />
                    </div>
                  )}
                </>
              ) : null}
              <div className="text-xs text-[var(--color-muted)] mt-2">{x.h.why}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="People" href="/clients">
        {humans.length === 0 ? <Empty>No tasks yet.</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-[var(--color-muted)]">
                <tr><th className="py-2">Person</th><th>Open</th><th>Late</th><th>Done this week</th><th>On time (30 days)</th><th>Open work</th></tr>
              </thead>
              <tbody>
                {humans.map(([name, p]) => (
                  <tr key={name} className="border-t border-[var(--color-line)]">
                    <td className="py-2 font-medium">{name}</td>
                    <td>{p.open}</td>
                    <td className={p.late ? "text-red-400" : ""}>{p.late}{p.oldestLate ? <span className="text-xs text-[var(--color-muted)]"> · oldest {p.oldestLate.slice(8, 10)}/{p.oldestLate.slice(5, 7)}</span> : null}</td>
                    <td>{p.doneWeek}</td>
                    <td>{p.withDeadline ? `${Math.round((p.onTime / p.withDeadline) * 100)}% of ${p.withDeadline}` : "—"}</td>
                    <td>{p.openHours ? `${Math.round(p.openHours)} hrs` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <p className="text-xs text-[var(--color-muted)]">
        How the numbers work: AI work comes from each agent&apos;s run log; approval rate is how many of its drafts you approved without rejecting; time saved = items done × the minutes the same job takes you by hand. People numbers come from tasks — assign a task to someone in Clients &amp; Tasks and they appear here.
      </p>
    </div>
  );
}
