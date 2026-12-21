import Link from "next/link";
import DeleteButton from "@/components/DeleteButton";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead, Section, Stat, levelTone } from "@/components/ui";
import { LEVELS, OPEN_STAGES, STAGES, d, inr, todayISO } from "@/lib/format";
import { giveAgentTask, saveLead } from "../../actions";

type SP = Promise<{ view?: string; stage?: string; q?: string; edit?: string; add?: string }>;

export default async function SalesPage({ searchParams }: { searchParams: SP }) {
  const { view = "due", stage, q, edit, add } = await searchParams;
  const sb = await createClient();
  const today = todayISO();

  let query = sb.from("leads").select("*");
  if (view === "due") query = query.in("stage", OPEN_STAGES as unknown as string[]).lte("next_follow_up", today);
  if (view === "open") query = query.in("stage", OPEN_STAGES as unknown as string[]);
  if (view === "won") query = query.eq("stage", "Closed Won");
  if (stage) query = query.eq("stage", stage);
  const qs = q?.replace(/[,()%*\\]/g, " ").trim();
  if (qs) query = query.or(`name.ilike.%${qs}%,business.ilike.%${qs}%,phone.ilike.%${qs}%,code.ilike.%${qs}%`);
  const [{ data: leads }, { data: all }] = await Promise.all([
    query.order("next_follow_up", { ascending: true, nullsFirst: false }).limit(300),
    sb.from("leads").select("stage, level, deal_value"),
  ]);
  const editing = edit ? (await sb.from("leads").select("*").eq("id", Number(edit)).single()).data : null;

  const counts = new Map<string, number>();
  all?.forEach((l) => counts.set(l.stage, (counts.get(l.stage) ?? 0) + 1));
  const pipeline = (all ?? []).filter((l) => ["Proposal", "Negotiation"].includes(l.stage)).reduce((a, l) => a + Number(l.deal_value || 0), 0);
  const hot = (all ?? []).filter((l) => l.level === "Hot" && OPEN_STAGES.includes(l.stage)).length;

  const tabs = [["due", "Due today"], ["open", "All open"], ["won", "Won"], ["all", "Everything"]];

  return (
    <div className="space-y-5">
      <PageHead title="Sales" sub="Leads, follow-ups and pipeline." right={<Link href="/sales?add=1" className="btn">+ Add lead</Link>} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Hot leads open" value={String(hot)} tone="warn" />
        <Stat label="In Proposal / Negotiation" value={inr(pipeline)} />
        <Stat label="Won (all time)" value={String(counts.get("Closed Won") ?? 0)} tone="good" />
        <Stat label="Total leads" value={String(all?.length ?? 0)} />
      </div>

      <div className="flex gap-1 overflow-x-auto">
        {STAGES.map((s) => (
          <Link key={s} href={`/sales?view=all&stage=${encodeURIComponent(s)}`} className={`rounded-lg px-3 py-1.5 text-xs whitespace-nowrap border border-[var(--color-line)] ${stage === s ? "bg-[var(--color-panel2)]" : ""}`}>
            {s} <span className="text-[var(--color-muted)]">{counts.get(s) ?? 0}</span>
          </Link>
        ))}
      </div>

      {(editing || add) && <LeadForm lead={editing} />}

      <Section
        title="Leads"
        right={
          <form className="flex gap-2">
            <input type="hidden" name="view" value={view} />
            <input name="q" defaultValue={q} placeholder="Search name, business, phone" className="w-44 md:w-64" />
          </form>
        }
      >
        <div className="flex gap-1 mb-3">
          {tabs.map(([k, label]) => (
            <Link key={k} href={`/sales?view=${k}`} className={`rounded-md px-3 py-1 text-xs ${view === k && !stage ? "bg-[var(--color-accent)] text-black" : "text-[var(--color-muted)] hover:text-white"}`}>{label}</Link>
          ))}
        </div>
        {leads?.length ? (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Lead</th><th>Service</th><th>Level</th><th>Stage</th><th>Next</th><th>Latest remark</th><th>Value</th><th /></tr></thead>
              <tbody>
                {leads.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <div className="font-medium">{l.name}</div>
                      <div className="text-xs text-[var(--color-muted)]">{l.code} · {l.business ?? ""} {l.phone ? `· ${l.phone}` : ""}</div>
                    </td>
                    <td className="text-xs">{l.service}<div className="text-[var(--color-muted)]">{l.source}</div></td>
                    <td><Badge tone={levelTone(l.level)}>{l.level ?? "—"}</Badge></td>
                    <td><Badge>{l.stage}</Badge></td>
                    <td className="text-xs whitespace-nowrap">
                      <span className={l.next_follow_up && l.next_follow_up <= today ? "text-[var(--color-gold)]" : ""}>{d(l.next_follow_up)}</span>
                      <div className="text-[var(--color-muted)] max-w-[180px] whitespace-normal">{l.next_action}</div>
                    </td>
                    <td className="text-xs text-[var(--color-muted)] max-w-[280px]">{l.latest_remark}</td>
                    <td className="text-xs whitespace-nowrap">{l.deal_value ? inr(l.deal_value) : ""}</td>
                    <td><Link href={`/sales?view=${view}${stage ? `&stage=${encodeURIComponent(stage)}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}&edit=${l.id}`} className="text-xs text-[var(--color-accent)] hover:underline">Edit</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty>No leads here.</Empty>}
      </Section>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function LeadForm({ lead }: { lead: Record<string, any> | null }) {
  const v = (k: string) => (lead?.[k] ?? "") as string;
  return (
    <Section title={lead ? `Edit ${lead.code} — ${lead.name}` : "New lead"} right={<Link href="/sales" className="text-xs text-[var(--color-muted)]">Close</Link>}>
      <form action={saveLead} className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
        {lead && <input type="hidden" name="id" value={lead.id} />}
        <L label="Name"><input name="name" defaultValue={v("name")} required /></L>
        <L label="Business"><input name="business" defaultValue={v("business")} /></L>
        <L label="Phone"><input name="phone" defaultValue={v("phone")} /></L>
        <L label="Email"><input name="email" defaultValue={v("email")} /></L>
        <L label="Service"><input name="service" defaultValue={v("service")} placeholder="Website / SEO / SMM / Meta Ads" /></L>
        <L label="Source"><input name="source" defaultValue={v("source")} placeholder="Meta Ads / Organic / Referral" /></L>
        <L label="Industry"><input name="industry" defaultValue={v("industry")} /></L>
        <L label="City"><input name="city" defaultValue={v("city")} /></L>
        <L label="Level">
          <select name="level" defaultValue={v("level")}><option value="">—</option>{LEVELS.map((x) => <option key={x}>{x}</option>)}</select>
        </L>
        <L label="Stage">
          <select name="stage" defaultValue={v("stage") || "New Lead"}>{STAGES.map((x) => <option key={x}>{x}</option>)}</select>
        </L>
        <L label="Deal value (₹)"><input name="deal_value" defaultValue={v("deal_value")} inputMode="numeric" /></L>
        <L label="Next follow-up"><input type="date" name="next_follow_up" defaultValue={v("next_follow_up")} /></L>
        <div className="md:col-span-2"><L label="Next action"><input name="next_action" defaultValue={v("next_action")} className="w-full" /></L></div>
        <div className="md:col-span-2"><L label={lead ? "Add remark (what happened today)" : "Remark"}><input name="new_remark" className="w-full" /></L></div>
        {lead?.latest_remark && <p className="md:col-span-4 text-xs text-[var(--color-muted)]">Latest: {lead.latest_remark}</p>}
        <div className="md:col-span-4"><button className="btn">Save lead</button>
          {lead && <DeleteButton table="leads" id={lead.id} label="Delete lead" />}</div>
      </form>
      {lead && (
        <form action={giveAgentTask} className="mt-4 pt-4 border-t border-[var(--color-line)] flex flex-col md:flex-row gap-2">
          <input type="hidden" name="related_type" value="lead" />
          <input type="hidden" name="related_id" value={lead.id} />
          <select name="agent_id" defaultValue="proposal">
            <option value="proposal">Proposal Writer</option>
            <option value="sales-followup">Sales Follow-up</option>
          </select>
          <input name="instruction" placeholder={`e.g. Write a proposal for ${lead.name} and send me the link`} className="flex-1" required />
          <button className="btn-ghost">Give to AI</button>
        </form>
      )}
    </Section>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 [&>input]:w-full [&>select]:w-full">
      <span className="text-xs text-[var(--color-muted)]">{label}</span>
      {children}
    </label>
  );
}
