import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead, Section } from "@/components/ui";
import { dt } from "@/lib/format";
import { approveApproval, decideApproval, rejectApproval } from "../../actions";

export default async function ApprovalsPage() {
  const sb = await createClient();
  const [pending, history, agents] = await Promise.all([
    sb.from("approvals").select("*").eq("status", "pending").order("created_at", { ascending: false }),
    sb.from("approvals").select("*").neq("status", "pending").order("decided_at", { ascending: false }).limit(30),
    sb.from("agents").select("id,name"),
  ]);
  const name = (id: string | null) => agents.data?.find((a) => a.id === id)?.name ?? "Agent";

  return (
    <div className="space-y-5">
      <PageHead title="Approvals" sub="Things your agents won't do without your yes: prices, discounts, ad changes, sensitive client messages." />
      <Section title={`Waiting (${pending.data?.length ?? 0})`}>
        {pending.data?.length ? (
          <ul className="space-y-3">
            {pending.data.map((ap) => (
              <li key={ap.id} className="rounded-lg bg-[var(--color-panel2)] p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted)]">
                  <Badge tone="violet">{name(ap.agent_id)}</Badge>{dt(ap.created_at)}
                  {ap.related_type && <span>· {ap.related_type} #{ap.related_id}</span>}
                </div>
                <div className="font-medium mt-2">{ap.title}</div>
                {ap.details && <p className="text-sm text-[var(--color-muted)] mt-1 whitespace-pre-wrap">{ap.details}</p>}
                <form action={decideApproval} className="mt-3 flex flex-col sm:flex-row gap-2">
                  <input type="hidden" name="id" value={ap.id} />
                  <input name="note" placeholder="Optional note for the agent (e.g. 'max 10%, only if paid today')" className="flex-1" />
                  <div className="flex gap-2">
                    <button formAction={approveApproval} className="btn">Approve</button>
                    <button formAction={rejectApproval} className="btn-ghost">Reject</button>
                  </div>
                </form>
              </li>
            ))}
          </ul>
        ) : <Empty>Nothing waiting.</Empty>}
      </Section>
      <Section title="Decided">
        {history.data?.length ? (
          <table className="tbl">
            <thead><tr><th>Decided</th><th>Agent</th><th>Item</th><th>Decision</th><th>Note</th></tr></thead>
            <tbody>
              {history.data.map((ap) => (
                <tr key={ap.id}>
                  <td className="whitespace-nowrap">{dt(ap.decided_at)}</td>
                  <td>{name(ap.agent_id)}</td>
                  <td>{ap.title}</td>
                  <td><Badge tone={ap.status === "approved" || ap.status === "done" ? "green" : "red"}>{ap.status}</Badge></td>
                  <td className="text-[var(--color-muted)]">{ap.decision_note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>No decisions yet.</Empty>}
      </Section>
    </div>
  );
}
