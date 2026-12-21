import { signIn } from "./actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="min-h-screen grid place-items-center p-6">
      <form action={signIn} className="card w-full max-w-sm p-7 space-y-4">
        <div>
          <div className="text-xs tracking-widest text-[var(--color-gold)]">SOCIAL PALETTE</div>
          <h1 className="text-2xl font-semibold mt-1">AI Command Center</h1>
          <p className="text-sm text-[var(--color-muted)] mt-1">Sign in to run your agency.</p>
        </div>
        <label className="block text-sm space-y-1">
          <span className="text-[var(--color-muted)]">Email</span>
          <input name="email" type="email" required className="w-full" autoComplete="email" />
        </label>
        <label className="block text-sm space-y-1">
          <span className="text-[var(--color-muted)]">Password</span>
          <input name="password" type="password" required className="w-full" autoComplete="current-password" />
        </label>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button className="btn w-full justify-center py-2">Sign in</button>
      </form>
    </main>
  );
}
