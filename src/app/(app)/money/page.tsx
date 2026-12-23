import Link from "next/link";
import DeleteButton from "@/components/DeleteButton";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead, Section, Stat, payTone } from "@/components/ui";
import { MONTHLY_TARGET, d, inr, monthStartISO } from "@/lib/format";
import { addExpense, payFixed, receivePayment, savePayment, setBankBalance } from "../../actions";
import { BUFFER, bankPosition } from "@/lib/bank";
import { dt, todayISO } from "@/lib/format";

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
  const bank = await bankPosition(sb);

  // Fixed monthly costs: check the next 1st (today if it is the 1st).
  const t = todayISO();
  const [ty, tm, td] = t.split("-").map(Number);
  const nextFirst = td === 1 ? t : new Date(Date.UTC(tm === 12 ? ty + 1 : ty, tm === 12 ? 0 : tm, 1)).toISOString().slice(0, 10);
  const [{ data: fixed }, { data: fixedPaid }] = await Promise.all([
    sb.from("fixed_expenses").select("*").eq("active", true).order("amount", { ascending: false }),
    sb.from("expenses").select("fixed_id").eq("for_month", nextFirst),
  ]);
  const paidIds = new Set((fixedPaid ?? []).map((e) => e.fixed_id));
  const fixedTotal = (fixed ?? []).reduce((a, x) => a + Number(x.amount || 0), 0);
  const fixedUnpaid = (fixed ?? []).filter((x) => !paidIds.has(x.id)).reduce((a, x) => a + Number(x.amount || 0), 0);
  const afterFixed = bank ? bank.free - fixedUnpaid : null;
  const monthLabel = new Date(nextFirst + "T00:00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  return (
    <div className="space-y-5">
      <PageHead title="Money" sub="Visible only to the owner." right={<a href="/backup" className="btn-ghost text-xs">⬇ Download data backup</a>} />
      <div className="card p-4 grid md:grid-cols-[1fr_1fr_1fr_auto] gap-4 items-end">
        <div>
          <div className="text-xs text-[var(--color-muted)]">Bank balance (now, estimated)</div>
          <div className="text-2xl font-semibold mt-1">{bank ? inr(bank.now) : "—"}</div>
          {bank && <div className="text-xs text-[var(--color-muted)]">You entered {inr(bank.entered)} on {dt(bank.asOf)}{bank.received || bank.spent ? ` · +${inr(bank.received)} in, −${inr(bank.spent)} out since` : ""}</div>}
        </div>
        <div>
          <div className="text-xs text-[var(--color-muted)]">Buffer (never touch)</div>
          <div className="text-2xl font-semibold mt-1">{inr(BUFFER)}</div>
        </div>
        <div>
          <div className="text-xs text-[var(--color-muted)]">Free to spend</div>
          <div className={`text-2xl font-semibold mt-1 ${bank && bank.free < 0 ? "text-red-400" : bank && bank.free < 25000 ? "text-[var(--color-gold)]" : "text-emerald-400"}`}>{bank ? inr(bank.free) : "—"}</div>
        </div>
        <form action={setBankBalance} className="flex gap-2">
          <input name="balance" placeholder="Actual bank ₹" inputMode="decimal" className="w-32" required />
          <button className="btn-ghost">Update</button>
        </form>
      </div>
      <div className="card p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="font-semibold">Monthly fixed costs · {monthLabel}</div>
            <div className="text-xs text-[var(--color-muted)]">Paid on the 1st. Total {inr(fixedTotal)} a month · still to pay for {monthLabel}: {inr(fixedUnpaid)}</div>
          </div>
          {afterFixed !== null && (
            fixedUnpaid === 0 ? <Badge tone="green">All paid ✓</Badge>
            : afterFixed >= 0 ? <Badge tone="green">Ready ✓ · {inr(afterFixed)} free after paying</Badge>
            : <Badge tone="red">Short by {inr(-afterFixed)} (without touching the {inr(BUFFER)} buffer)</Badge>
          )}
        </div>
        <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {(fixed ?? []).map((x) => {
            const isPaid = paidIds.has(x.id);
            return (
              <div key={x.id} className={`rounded-lg border p-3 ${isPaid ? "border-emerald-500/30 bg-emerald-500/5" : "border-[var(--color-line)]"}`}>
                <div className="flex justify-between text-sm"><span>{x.name}</span><span className="font-semibold">{inr(x.amount)}{x.is_estimate ? " ~" : ""}</span></div>
                <div className="mt-2">
                  {isPaid ? <span className="text-xs text-emerald-400">Paid for {monthLabel}</span> : (
                    <form action={payFixed} className="flex gap-1">
                      <input type="hidden" name="fixed_id" value={x.id} />
                      <input type="hidden" name="for_month" value={nextFirst} />
                      <input name="amount" defaultValue={x.amount} className="w-24 text-xs" inputMode="numeric" />
                      <button className="btn-ghost text-xs">Mark paid</button>
                    </form>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-2 text-[11px] text-[var(--color-muted)]">~ = estimate. “Ready” means free-to-spend money covers what is still unpaid, keeping the buffer safe.</div>
      </div>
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
              <thead><tr><th>Client</th><th>Details</th><th>Due</th><th>Amount</th><th>Received</th><th>Balance</th><th>Status</th><th>Invoice</th><th>Mark received</th></tr></thead>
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
                    <td><Link href={`/invoice/${p.id}`} className="btn-ghost text-xs whitespace-nowrap">⬇ Invoice</Link></td>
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
            {["Freelancer", "Influencer payout", "Tools", "Meta Ads", "Domain/Hosting", "Salary", "Office", "Tax", "Misc (unexplained)", "Other"].map((c) => <option key={c}>{c}</option>)}
          </select>
          <input name="description" placeholder="Description" />
          <input name="amount" placeholder="₹" inputMode="numeric" required />
          <button className="btn justify-center">Add</button>
        </form>
        {exp?.length ? (
          <table className="tbl">
            <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th><th></th></tr></thead>
            <tbody>{exp.map((e) => { const misc = e.category === "Misc (unexplained)"; return (<tr key={e.id} className={misc ? "text-red-400" : ""}><td className="text-xs">{d(e.spent_on)}</td><td>{misc ? <span className="rounded bg-red-500/15 px-2 py-0.5 text-xs text-red-300">{e.category}</span> : e.category}</td><td className={misc ? "" : "text-[var(--color-muted)]"}>{e.description}</td><td>{inr(e.amount)}</td><td><form><DeleteButton table="expenses" id={e.id} /></form></td></tr>); })}</tbody>
          </table>
        ) : <Empty>No expenses logged this month.</Empty>}
      </Section>
    </div>
  );
}
