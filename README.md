# Social Palette OS — AI Command Center + Agency OS

Private web app for Social Palette Digital Solution LLP.

- **Command Center**: money vs ₹3L target, follow-ups due, late tasks, AI team status, approvals, done today
- **AI Team**: turn agents on/off, Run now, give jobs (picked up by the hourly Job Dispatcher)
- **Approvals**: agents ask before prices, discounts, ad changes or sensitive client messages
- **Sales / Clients & Tasks / Money / Content**: edit everything from phone or laptop

Stack: Next.js 15 (App Router) + Supabase (Postgres, Auth, RLS) + Vercel.

## Setup
1. Supabase: run `supabase/migrations/0001_init.sql`, then `0002_seed_from_sheets.sql` (one-time import from the Social Palette System sheets).
2. Supabase Auth: create the owner user (first user automatically becomes `owner`). Disable public sign-ups.
3. Vercel: import this repo, set env vars `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## How agents talk to the app
Claude scheduled tasks write to Supabase:
- `agent_runs` — one row per run (status, one-line summary)
- `approvals` — questions for Shivamm; agents read decisions on their next run
- `agent_jobs` — "Run now" / tasks from the app; the Job Dispatcher picks them up hourly 9 AM–9 PM
- `agents.enabled` — every agent checks this first and skips if off
