import Link from "next/link";

export function PageHead({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div>
        <h1 className="text-xl md:text-2xl font-semibold">{title}</h1>
        {sub && <p className="text-sm text-[var(--color-muted)] mt-1">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "good" | "bad" | "warn" }) {
  const color = tone === "good" ? "text-emerald-400" : tone === "bad" ? "text-red-400" : tone === "warn" ? "text-[var(--color-gold)]" : "text-white";
  return (
    <div className="card p-4">
      <div className="text-xs text-[var(--color-muted)]">{label}</div>
      <div className={`text-2xl font-semibold mt-1 ${color}`}>{value}</div>
      {hint && <div className="text-xs text-[var(--color-muted)] mt-1">{hint}</div>}
    </div>
  );
}

export function Section({ title, href, children, right }: { title: string; href?: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        <div className="flex items-center gap-3">
          {right}
          {href && <Link href={href} className="text-xs text-[var(--color-accent)] hover:underline">View all →</Link>}
        </div>
      </div>
      {children}
    </section>
  );
}

const toneMap: Record<string, string> = {
  green: "bg-emerald-500/15 text-emerald-300",
  red: "bg-red-500/15 text-red-300",
  gold: "bg-amber-500/15 text-amber-300",
  violet: "bg-violet-500/15 text-violet-300",
  gray: "bg-white/5 text-[var(--color-muted)]",
  blue: "bg-sky-500/15 text-sky-300",
};

export function Badge({ children, tone = "gray" }: { children: React.ReactNode; tone?: keyof typeof toneMap | string }) {
  return <span className={`inline-block rounded-md px-2 py-0.5 text-xs whitespace-nowrap ${toneMap[tone] ?? toneMap.gray}`}>{children}</span>;
}

export function levelTone(level?: string | null) {
  return level === "Hot" ? "red" : level === "Warm" ? "gold" : level === "Cold" ? "blue" : "gray";
}
export function runTone(status?: string | null) {
  return status === "success" ? "green" : status === "failed" ? "red" : status === "partial" ? "gold" : status === "running" ? "violet" : "gray";
}
export function payTone(status?: string | null) {
  return status === "Paid" ? "green" : status === "Overdue" ? "red" : status === "Due this week" ? "gold" : "gray";
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-[var(--color-muted)] py-3">{children}</p>;
}
