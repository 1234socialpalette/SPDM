import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const TABLES = ["clients", "tasks", "leads", "payments", "expenses", "fixed_expenses", "bank_balance", "content", "agents", "agent_runs", "approvals"];

// Full copy of the app's data as one JSON file (only what the signed-in owner can read).
export async function GET() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), by: user.email };
  for (const t of TABLES) {
    const rows: unknown[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from(t).select("*").range(from, from + 999);
      if (error) { out[t] = { error: error.message }; break; }
      rows.push(...(data ?? []));
      if (!data || data.length < 1000) { out[t] = rows; break; }
    }
  }
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="social-palette-os-backup-${stamp}.json"`,
    },
  });
}
