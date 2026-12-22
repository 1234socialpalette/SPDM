export const IST = "Asia/Kolkata";

export function todayISO(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: IST }).format(new Date());
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function monthStartISO(): string {
  return todayISO().slice(0, 8) + "01";
}

export function inr(n: number | string | null | undefined): string {
  const v = Number(n ?? 0);
  return "₹" + v.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

export function d(iso: string | null | undefined): string {
  if (!iso) return "—";
  const dt = new Date(iso.length === 10 ? iso + "T00:00:00" : iso);
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", timeZone: IST });
}

export function dt(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit", month: "short", hour: "numeric", minute: "2-digit", timeZone: IST,
  });
}

export function ago(iso: string | null | undefined): string {
  if (!iso) return "never";
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export const STAGES = [
  "New Lead", "RNR", "Connected", "Qualified", "Discovery Call", "Prospect",
  "Proposal", "Negotiation", "Closed Won", "Lost", "Junk",
] as const;
export const OPEN_STAGES = STAGES.filter((s) => !["Closed Won", "Lost", "Junk"].includes(s));
export const LEVELS = ["Hot", "Warm", "Cold", "Junk"] as const;
export const TASK_STATUS = ["To Do", "In Progress", "Waiting", "Done"] as const;
export const CONTENT_STATUS = ["To Do", "Script ready", "Shot", "Edited", "Posted", "Skipped"] as const;
export const MONTHLY_TARGET = 300000;

export const LOST_REASONS = ["Budget", "Went with another agency", "Ghosted / no response", "Not clear / unsure", "Plan cancelled (client side)", "Not needed", "Timing - later", "Junk / not a real lead", "Other"] as const;
export const WON_REASONS = ["Price / offer", "Trust in founder", "Portfolio / past work", "Referral", "Speed / fast delivery", "Other"] as const;
export const HIDE_CLOSED_AFTER_DAYS = 45;
