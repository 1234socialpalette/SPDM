import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead, Section, runTone } from "@/components/ui";
import { ago, dt } from "@/lib/format";
import { cancelJob, giveAgentTask, requestSchedule, runAgentNow, toggleAgent } from "../../actions";

export default async function AgentsPage() {
  const sb = await createClient();
  const [agents, runs, jobs] = await Promise.all([
    sb.from("agents").select("*").order("sort"),
    sb.from("agent_runs").select("*").order("started_at", { ascending: false }).limit(60),
    sb.from("agent_jobs").select("*").order("requested_at", { ascending: false }).limit(30),
  ]);
  const byAgent = new Map<string, NonNullable<typeof runs.data>>();
  runs.data?.forEach((r) => byAgent.set(r.agent_id, [...(byAgent.get(r.agent_id) ?? []), r]));
  const depts = ["CEO", "Sales", "Marketing", "Operations", "Growth"];

  return (
    <div className="space-y-5">
      <PageHead title="AI Team" sub="Every agent starts OFF. Press Schedule to ask Claude to set up its daily run, then turn it On. Run now and jobs are picked up by the Job Dispatcher once it is scheduled." />
      <div className="card p-4 text-sm text-[var(--color-muted)]">
        <b className="text-white">How starting works:</b> 1) press <b className="text-white">Schedule</b> on an agent → 2) open Claude and say <i>&quot;start the requested agents&quot;</i> → Claude creates the scheduled task and marks it <Badge tone="green">Scheduled</Badge> → 3) press <b className="text-white">Turn on</b>. Turning an agent off makes it skip its runs immediately.
      </div>

      <Section title="Give the team a job">
        <form action={giveAgentTask} className="grid md:grid-cols-[220px_1fr_auto] gap-2">
          <select name="agent_id" defaultValue="proposal">
            {agents.data?.filter((a) => a.id !== "dispatcher").map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <input name="instruction" placeholder="e.g. Proposal for SP0004 — website + SEO, send me the doc link" required />
          <button className="btn justify-center">Send job</button>
        </form>
      </Section>

      {depts.map((dep) => {
        const list = agents.data?.filter((a) => a.department === dep) ?? [];
        if (!list.length) return null;
        return (
          <div key={dep}>
            <h2 className="text-xs tracking-widest text-[var(--color-muted)] mb-2">{dep.toUpperCase()}</h2>
            <div className="grid lg:grid-cols-2 gap-3">
              {list.map((a) => {
                const r = byAgent.get(a.id) ?? [];
                const last = r[0];
                return (
                  <div key={a.id} className="card p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium flex flex-wrap items-center gap-2">
                          {a.name}
                          {a.enabled ? <Badge tone="green">On</Badge> : <Badge>Off</Badge>}
                          {a.needs_laptop && <Badge tone="blue">needs laptop</Badge>}
                          <Badge tone={a.schedule_status === "scheduled" ? "green" : a.schedule_status === "requested" ? "gold" : "gray"}>
                            {a.schedule_status === "scheduled" ? "Scheduled" : a.schedule_status === "requested" ? "Schedule requested" : a.schedule_status === "paused" ? "Paused" : "Not scheduled"}
                          </Badge>
                        </div>
                        <div className="text-xs text-[var(--color-muted)] mt-1">{a.description}</div>
                        <div className="text-xs mt-2">⏰ {a.schedule_text}</div>
                      </div>
                      <div className="flex flex-col gap-2 shrink-0">
                        <form action={toggleAgent}>
                          <input type="hidden" name="id" value={a.id} />
                          <input type="hidden" name="enabled" value={String(!a.enabled)} />
                          <button className="btn-ghost w-full justify-center">{a.enabled ? "Turn off" : "Turn on"}</button>
                        </form>
                        <form action={requestSchedule}>
                          <input type="hidden" name="id" value={a.id} />
                          <input type="hidden" name="schedule_text" value={a.schedule_text ?? ""} />
                          <input type="hidden" name="want" value={a.schedule_status === "scheduled" || a.schedule_status === "requested" ? "unschedule" : "schedule"} />
                          <button className="btn-ghost w-full justify-center">{a.schedule_status === "scheduled" || a.schedule_status === "requested" ? "Unschedule" : "Schedule"}</button>
                        </form>
                        {a.id !== "dispatcher" && (
                          <form action={runAgentNow}>
                            <input type="hidden" name="id" value={a.id} />
                            <button className="btn w-full justify-center">Run now</button>
                          </form>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 border-t border-[var(--color-line)] pt-2">
                      {last ? (
                        <ul className="space-y-1">
                          {r.slice(0, 3).map((x) => (
                            <li key={x.id} className="flex gap-2 text-xs">
                              <Badge tone={runTone(x.status)}>{x.status}</Badge>
                              <span className="text-[var(--color-muted)] shrink-0">{ago(x.started_at)}</span>
                              <span className="truncate">{x.summary}</span>
                            </li>
                          ))}
                        </ul>
                      ) : <p className="text-xs text-[var(--color-muted)]">No runs yet.</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      <Section title="Jobs queue">
        {jobs.data?.length ? (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>When</th><th>Agent</th><th>Job</th><th>Status</th><th>Result</th><th /></tr></thead>
              <tbody>
                {jobs.data.map((j) => (
                  <tr key={j.id}>
                    <td className="whitespace-nowrap">{dt(j.requested_at)}</td>
                    <td>{agents.data?.find((a) => a.id === j.agent_id)?.name ?? "—"}</td>
                    <td>{j.instruction}</td>
                    <td><Badge tone={j.status === "done" ? "green" : j.status === "failed" ? "red" : j.status === "queued" ? "gold" : "gray"}>{j.status}</Badge></td>
                    <td className="text-[var(--color-muted)]">{j.result ?? ""}</td>
                    <td>{j.status === "queued" && (
                      <form action={cancelJob}><input type="hidden" name="id" value={j.id} /><button className="text-xs text-red-300 hover:underline">Cancel</button></form>
                    )}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty>No jobs yet.</Empty>}
      </Section>
    </div>
  );
}
