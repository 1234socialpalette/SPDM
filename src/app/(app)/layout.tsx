import { Suspense } from "react";
import Nav from "@/components/Nav";
import Saved from "@/components/Saved";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const [{ data: { user } }, { count }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("approvals").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  return (
    <div className="md:flex min-h-screen">
      <aside className="md:w-60 md:min-h-screen border-b md:border-b-0 md:border-r border-[var(--color-line)] p-3 md:p-4 md:sticky md:top-0 md:h-screen flex flex-col gap-4">
        <div className="flex items-center justify-between md:block">
          <div>
            <div className="text-[10px] tracking-[0.2em] text-[var(--color-gold)]">SOCIAL PALETTE</div>
            <div className="font-semibold">AI Command Center</div>
          </div>
          <form action={signOut} className="md:hidden"><button className="btn-ghost">Sign out</button></form>
        </div>
        <Nav pending={count ?? 0} />
        <div className="hidden md:block mt-auto text-xs text-[var(--color-muted)] space-y-2">
          <div className="truncate">{user?.email}</div>
          <form action={signOut}><button className="btn-ghost w-full justify-center">Sign out</button></form>
        </div>
      </aside>
      <main className="flex-1 p-4 md:p-8 max-w-[1400px]">{children}</main>
      <Suspense fallback={null}><Saved /></Suspense>
    </div>
  );
}
