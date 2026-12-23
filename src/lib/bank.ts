import type { SupabaseClient } from "@supabase/supabase-js";

export const BUFFER = 50000;

// Last balance Shivamm entered, plus money received and minus expenses logged after that moment.
export async function bankPosition(sb: SupabaseClient) {
  const { data: last } = await sb.from("bank_balance").select("balance, as_of").order("as_of", { ascending: false }).limit(1).maybeSingle();
  if (!last) return null;
  const asOf = last.as_of as string;
  const asOfDate = asOf.slice(0, 10);
  const [{ data: inn }, { data: out }] = await Promise.all([
    sb.from("payments").select("received, received_on, updated_at").gt("received", 0).gte("updated_at", asOf),
    sb.from("expenses").select("amount").gte("created_at", asOf),
  ]);
  const received = (inn ?? []).filter((p) => (p.received_on ?? "") >= asOfDate).reduce((a, p) => a + Number(p.received || 0), 0);
  const spent = (out ?? []).reduce((a, e) => a + Number(e.amount || 0), 0);
  const now = Number(last.balance) + received - spent;
  return { entered: Number(last.balance), asOf, received, spent, now, free: now - BUFFER };
}
