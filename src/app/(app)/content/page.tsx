import DeleteButton from "@/components/DeleteButton";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead, Section, Stat } from "@/components/ui";
import { CONTENT_STATUS, addDaysISO, d, todayISO } from "@/lib/format";
import { saveContent } from "../../actions";

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const { week } = await searchParams;
  const offset = Number(week ?? 0);
  const today = todayISO();
  const dow = (new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7; // 0 = Monday
  const from = addDaysISO(today, offset * 7 - dow);
  const to = addDaysISO(from, 6);
  const sb = await createClient();
  const { data: items } = await sb.from("content").select("*").gte("publish_on", from).lte("publish_on", to).order("publish_on").order("format");
  const posted = items?.filter((i) => i.status === "Posted").length ?? 0;
  const reach = items?.reduce((a, i) => a + (i.reach ?? 0), 0) ?? 0;
  const enq = items?.reduce((a, i) => a + (i.enquiries ?? 0), 0) ?? 0;

  const days = Array.from({ length: 7 }, (_, i) => addDaysISO(from, i));

  return (
    <div className="space-y-5">
      <PageHead
        title="Content"
        sub="Social Palette's own reels, posts and stories."
        right={
          <div className="flex gap-2">
            <Link href={`/content?week=${offset - 1}`} className="btn-ghost">← Prev</Link>
            <Link href="/content" className="btn-ghost">This week</Link>
            <Link href={`/content?week=${offset + 1}`} className="btn-ghost">Next →</Link>
          </div>
        }
      />
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Planned" value={String(items?.length ?? 0)} hint={`${d(from)} – ${d(to)}`} />
        <Stat label="Posted" value={String(posted)} tone="good" />
        <Stat label="Reach / enquiries" value={`${reach.toLocaleString("en-IN")} / ${enq}`} />
      </div>

      <Section title="Add content">
        <form action={saveContent} className="grid md:grid-cols-[140px_120px_1fr_150px_140px_auto] gap-2 text-sm">
          <input type="date" name="publish_on" defaultValue={today} required />
          <select name="format" defaultValue="Reel">{["Reel", "Post", "Carousel", "Story", "Short", "Long video", "LinkedIn"].map((f) => <option key={f}>{f}</option>)}</select>
          <input name="title" placeholder="Title / hook" required />
          <input name="style" placeholder="Founder / Motion / Musical" />
          <input name="industry" placeholder="Industry" />
          <button className="btn justify-center">Add</button>
        </form>
      </Section>

      {days.map((day) => {
        const list = items?.filter((i) => i.publish_on === day) ?? [];
        if (!list.length) return null;
        return (
          <Section key={day} title={`${new Date(day + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" })}${day === today ? " · Today" : ""}`}>
            <ul className="divide-y divide-[var(--color-line)]">
              {list.map((c) => (
                <li key={c.id} className="py-2 flex flex-col md:flex-row md:items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm"><span className="text-[var(--color-muted)] mr-2">{c.format}</span>{c.title}</div>
                    <div className="text-xs text-[var(--color-muted)]">{[c.style, c.industry, c.cta].filter(Boolean).join(" · ")}{c.script_url && <> · <a href={c.script_url} target="_blank" className="text-[var(--color-accent)]">script</a></>}</div>
                  </div>
                  <form action={saveContent} className="flex flex-wrap gap-1 items-center">
                    <input type="hidden" name="id" value={c.id} />
                    <select name="status" defaultValue={c.status}>{CONTENT_STATUS.map((s) => <option key={s}>{s}</option>)}</select>
                    <input name="post_link" defaultValue={c.post_link ?? ""} placeholder="Post link" className="w-36" />
                    <input name="reach" defaultValue={c.reach ?? ""} placeholder="Reach" className="w-20" inputMode="numeric" />
                    <input name="enquiries" defaultValue={c.enquiries ?? ""} placeholder="Enq." className="w-16" inputMode="numeric" />
                    <button className="btn-ghost">Save</button>
                    <Badge tone={c.status === "Posted" ? "green" : c.status === "Skipped" ? "red" : "gray"}>{c.status}</Badge>
                    <DeleteButton table="content" id={c.id} />
                  </form>
                </li>
              ))}
            </ul>
          </Section>
        );
      })}
      {!items?.length && <Empty>Nothing planned this week. The Content Engine fills this every Monday.</Empty>}
    </div>
  );
}
