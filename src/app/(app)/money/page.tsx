import DeleteButton from "@/components/DeleteButton";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead, Section, Stat, payTone } from "@/components/ui";
import { MONTHLY_TARGET, d, inr, monthStartISO } from "@/lib/format";
import { addExpense, receivePayment, savePayment } from "../../actions";

export default async function MoneyPage() {
  const sb = await createClient();
  const ms = monthStartISO();
  const [{ data: pays }, { data: clients }, { data: exp }] = await Promise.all([
    sb.from("v_payments").select("*").order("due_date", { ascending: true, nullsFirst: false }).limit(300),
    sb.from("clients").select("id,name").order("name"),
    sb.from("expenses").select("*").gte("spent_on", ms).order("spent_on", { ascending: false }),
  ]);
  const collected = (pays ?? []).filter((p) => p.received_on && p.received_on >= ms).reduce((a, p) => a + Number(p.received || 0), 0);
  const pending = (pays ?? []).filter((p) => p.status !== "Paid");
  const overdue = pending.filter((p) => p.status === "Overdue").reduce((a, p) => a + Number(p.balance || 0), 0);
  const toCollect = pending.reduce((a, p) => a + Number(p.balance || 0), 0);
  const spent = (exp ?? []).reduce((a, e) => a + Number(e.amount || 0), 0);

  return (
    <div className="space-y-5">
      <PageHead title="Money" sub="Visible only to the owner." />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Collected this month" value={inr(collected)} hint={`Target ${inr(MONTHLY_TARGET)}`} tone="good" />
        <Stat label="Still to collect" value={inr(toCollect)} hint={`${pending.length} payments`} tone="warn" />
        <Stat label="Overdue" value={inr(overdue)} tone={overdue ? "bad" : "good"} />
        <Stat label="Spent this month" value={inr(spent)} hint={`Profit so far ${inr(collected - spent)}`} />
      </div>

      <Section title="Payments">
        <form action={savePayment} className="grid md:grid-cols-[180px_1fr_120px_140px_auto] gap-2 mb-4 text-sm">
          <select name="client_id" required defaultValue="">
            <option value="" disabled>Client…</option>
            {clients?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input name="details" placeholder="What for (e.g. Monthly fee Jan)" />
          <input name="amount_due" placeholder="₹ amount" inputMode="numeric" required />
          <input type="date" name="due_date" />
          <button className="btn justify-center">Add due</button>
        </form>
        {pays?.length ? (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Client</th><th>Details</th><th>Due</th><th>Amount</th><th>Received</th><th>Balance</th><th>Status</th><th>Mark received</th></tr></thead>
              <tbody>
                {pays.map((p) => (
                  <tr key={p.id}>
                    <td>{p.client_name}</td>
                    <td className="text-xs text-[var(--color-muted)]">{p.details}</td>
                    <td className="text-xs whitespace-nowrap">{d(p.due_date)}</td>
                    <td>{inr(p.amount_due)}</td>
                    <td className="text-xs">{inr(p.received)}{p.received_on && <div className="text-[var(--color-muted)]">{d(p.received_on)}</div>}</td>
                    <td>{inr(p.balance)}</td>
                    <td><Badge tone={payTone(p.status)}>{p.status}</Badge></td>
                    <td>
                      {p.status !== "Paid" && (
                        <form action={receivePayment} className="flex gap-1">
                          <input type="hidden" name="id" value={p.id} />
                          <input name="amount" defaultValue={p.balance} className="w-24" inputMode="numeric" />
                          <select name="mode" defaultValue="Bank"><option>Bank</option><option>UPI</option><option>Razorpay</option><option>Cash</option></select>
                          <button className="btn-ghost">✓</button>
                        </form>
                      )}
                      <form className="mt-1"><DeleteButton table="payments" id={p.id} /></form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty>No payments yet.</Empty>}
      </Section>

      <Section title="Expenses this month">
        <form action={addExpense} className="grid md:grid-cols-[140px_170px_1fr_120px_auto] gap-2 mb-4 text-sm">
          <input type="date" name="spent_on" />
          <select name="category" defaultValue="Tools">
            {["Freelancer", "Influencer payout", "Tools", "Meta Ads", "Domain/Hosting", "Salary", "Office", "Tax", "Other"].map((c) => <option key={c}>{c}</option>)}
          </select>
          <input name="description" placeholder="Description" />
          <input name="amount" placeholder="₹" inputMode="numeric" required />
          <button className="btn justify-center">Add</button>
        </form>
        {exp?.length ? (
          <table className="tbl">
            <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th><th></th></tr></thead>
            <tbody>{exp.map((e) => (<tr key={e.id}><td className="text-xs">{d(e.spent_on)}</td><td>{e.category}</td><td className="text-[var(--color-muted)]">{e.description}</td><td>{inr(e.amount)}</td><td><form><DeleteButton table="expenses" id={e.id} /></form></td></tr>))}</tbody>
          </table>
        ) : <Empty>No expenses logged this month.</Empty>}
      </Section>
    </div>
  );
}
