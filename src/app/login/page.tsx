import { sendCode, verifyCode } from "./actions";

type SP = Promise<{ error?: string; sent?: string }>;

export default async function LoginPage({ searchParams }: { searchParams: SP }) {
  const { error, sent } = await searchParams;
  return (
    <main className="min-h-screen grid place-items-center p-6">
      <div className="card w-full max-w-sm p-7 space-y-4">
        <div>
          <div className="text-xs tracking-widest text-[var(--color-gold)]">SOCIAL PALETTE</div>
          <h1 className="text-2xl font-semibold mt-1">AI Command Center</h1>
          <p className="text-sm text-[var(--color-muted)] mt-1">
            {sent ? `We emailed a login link to ${sent}. Click it, or type the code from the email.` : "Sign in with your email. No password needed."}
          </p>
        </div>
        {!sent ? (
          <form action={sendCode} className="space-y-3">
            <input name="email" type="email" required placeholder="you@example.com" className="w-full" autoComplete="email" />
            <button className="btn w-full justify-center py-2">Email me a login link</button>
          </form>
        ) : (
          <form action={verifyCode} className="space-y-3">
            <input type="hidden" name="email" value={sent} />
            <input name="token" inputMode="numeric" placeholder="Code from email (if shown)" className="w-full tracking-widest" />
            <button className="btn w-full justify-center py-2">Verify code</button>
            <a href="/login" className="block text-center text-xs text-[var(--color-muted)] hover:text-white">Use a different email</a>
          </form>
        )}
        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>
    </main>
  );
}
