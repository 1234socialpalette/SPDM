-- Social Palette OS: AI Command Center + Agency OS
-- Run once in Supabase (SQL editor or migration).


-- ---------- People ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'owner' check (role in ('owner','sales','ops')),
  created_at timestamptz not null default now()
);

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid());
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'owner');
$$;

-- First user to sign up becomes owner; later users get no profile until the owner adds them.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Only allowed emails may create an account (add team emails here later).
  if lower(new.email) not in ('contact.socialpalette@gmail.com') then
    raise exception 'Sign-ups are closed for this email';
  end if;
  if not exists (select 1 from public.profiles) then
    insert into public.profiles (id, full_name, role)
    values (new.id, coalesce(new.raw_user_meta_data->>'full_name', 'Shivamm'), 'owner');
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- Shared updated_at ----------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- ---------- Sales ----------
create table if not exists public.leads (
  id bigint generated always as identity primary key,
  code text unique,                 -- SP0001
  name text not null,
  business text,
  phone text,
  whatsapp text,
  email text,
  service text,
  source text,
  level text check (level in ('Hot','Warm','Cold','Junk')),
  stage text not null default 'New Lead' check (stage in (
    'New Lead','RNR','Connected','Qualified','Discovery Call','Prospect',
    'Proposal','Negotiation','Closed Won','Lost','Junk')),
  industry text,
  city text,
  deal_value numeric(12,2),
  lead_date date default current_date,
  last_contact date,
  next_follow_up date,
  next_action text,
  latest_remark text,
  old_remarks text,
  closed_date date,
  lost_reason text,
  priority_score int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists leads_follow_up_idx on public.leads (next_follow_up);
create index if not exists leads_stage_idx on public.leads (stage);

-- ---------- Clients & delivery ----------
create table if not exists public.clients (
  id bigint generated always as identity primary key,
  name text not null unique,
  type text not null default 'Client' check (type in ('Client','Internal')),
  status text not null default 'Active' check (status in ('Active','On Hold','Closed')),
  services text[] default '{}',
  billing text check (billing in ('Monthly','One-time','Campaign','Internal')),
  fee numeric(12,2),
  contact text,
  phone text,
  email text,
  next_step text,
  main_link text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id bigint generated always as identity primary key,
  code text unique,                 -- TK0001
  title text not null,
  client_id bigint references public.clients(id) on delete set null,
  service text,
  priority int not null default 2 check (priority between 1 and 3),
  status text not null default 'To Do' check (status in ('To Do','In Progress','Waiting','Done')),
  assignee text not null default 'Shivamm',   -- 'Shivamm' | 'AI agent' | freelancer name
  deadline date,
  est_hours numeric(5,1),
  done_on date,
  link text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tasks_status_idx on public.tasks (status, deadline);

-- ---------- Money ----------
create table if not exists public.payments (
  id bigint generated always as identity primary key,
  client_id bigint references public.clients(id) on delete set null,
  service text,
  details text,
  amount_due numeric(12,2) not null,
  due_date date,
  received numeric(12,2) not null default 0,
  received_on date,
  mode text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id bigint generated always as identity primary key,
  spent_on date not null default current_date,
  category text not null,           -- Freelancer, Tools, Ads, Domain/Hosting, Salary, Office, Tax, Other
  description text,
  amount numeric(12,2) not null,
  mode text,
  created_at timestamptz not null default now()
);

create or replace view public.v_payments with (security_invoker = true) as
select p.*,
  c.name as client_name,
  (p.amount_due - p.received) as balance,
  case
    when p.received >= p.amount_due then 'Paid'
    when p.due_date is null then 'Pending'
    when p.due_date < current_date then 'Overdue'
    when p.due_date <= current_date + 7 then 'Due this week'
    else 'Upcoming'
  end as status
from public.payments p left join public.clients c on c.id = p.client_id;

-- ---------- Agency's own content ----------
create table if not exists public.content (
  id bigint generated always as identity primary key,
  publish_on date not null,
  platform text default 'Instagram',
  format text check (format in ('Reel','Post','Carousel','Story','Short','Long video','LinkedIn')),
  title text not null,
  style text,
  on_camera boolean default false,
  industry text,
  cta text,
  status text not null default 'To Do' check (status in ('To Do','Script ready','Shot','Edited','Posted','Skipped')),
  script_url text,
  post_link text,
  reach int,
  enquiries int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists content_date_idx on public.content (publish_on);

-- ---------- AI team ----------
create table if not exists public.agents (
  id text primary key,              -- 'ceo-brief', 'sales-followup' ...
  name text not null,
  department text not null,         -- CEO, Sales, Marketing, Operations, Growth
  description text,
  schedule_text text,               -- human readable, e.g. 'Mon-Sat 8:43 AM'
  enabled boolean not null default false,       -- every agent starts OFF
  schedule_status text not null default 'not_scheduled' check (schedule_status in ('not_scheduled','requested','scheduled','paused')),
  needs_laptop boolean not null default false,
  trigger_id text,                  -- Claude scheduled task id
  sort int not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.agent_runs (
  id bigint generated always as identity primary key,
  agent_id text not null references public.agents(id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'success' check (status in ('running','success','partial','failed','skipped')),
  summary text,                     -- one line shown on the dashboard
  items_done int default 0,
  details jsonb default '{}'::jsonb,
  error text
);
create index if not exists agent_runs_agent_idx on public.agent_runs (agent_id, started_at desc);

create table if not exists public.approvals (
  id bigint generated always as identity primary key,
  agent_id text references public.agents(id) on delete set null,
  run_id bigint references public.agent_runs(id) on delete set null,
  title text not null,
  details text,
  related_type text,                -- lead, client, task, payment, content
  related_id bigint,
  status text not null default 'pending' check (status in ('pending','approved','rejected','done')),
  decision_note text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists approvals_status_idx on public.approvals (status, created_at desc);

create table if not exists public.agent_jobs (
  id bigint generated always as identity primary key,
  agent_id text references public.agents(id) on delete set null,
  kind text not null default 'task' check (kind in ('run_now','task','schedule','unschedule')),
  instruction text,
  related_type text,
  related_id bigint,
  status text not null default 'queued' check (status in ('queued','running','done','failed','cancelled')),
  result text,
  requested_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists agent_jobs_status_idx on public.agent_jobs (status, requested_at);

-- ---------- Triggers ----------
do $$ declare t text; begin
  foreach t in array array['leads','clients','tasks','payments','content'] loop
    execute format('drop trigger if exists touch_%1$s on public.%1$s', t);
    execute format('create trigger touch_%1$s before update on public.%1$s for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- Auto codes SP0001 / TK0001
create or replace function public.set_lead_code() returns trigger language plpgsql as $$
begin
  if new.code is null then
    new.code := 'SP' || lpad((coalesce((select max(substring(code from 3)::int) from public.leads where code ~ '^SP[0-9]+$'), 0) + 1)::text, 4, '0');
  end if;
  return new;
end $$;
drop trigger if exists lead_code on public.leads;
create trigger lead_code before insert on public.leads for each row execute function public.set_lead_code();

create or replace function public.set_task_code() returns trigger language plpgsql as $$
begin
  if new.code is null then
    new.code := 'TK' || lpad((coalesce((select max(substring(code from 3)::int) from public.tasks where code ~ '^TK[0-9]+$'), 0) + 1)::text, 4, '0');
  end if;
  return new;
end $$;
drop trigger if exists task_code on public.tasks;
create trigger task_code before insert on public.tasks for each row execute function public.set_task_code();

-- ---------- Row level security: staff only ----------
do $$ declare t text; begin
  foreach t in array array['profiles','leads','clients','tasks','payments','expenses','content','agents','agent_runs','approvals','agent_jobs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists staff_all on public.%I', t);
    execute format('create policy staff_all on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;

-- Only the owner sees money (ready for team roles later)
drop policy if exists staff_all on public.payments;
create policy owner_all on public.payments for all to authenticated using (public.is_owner()) with check (public.is_owner());
drop policy if exists staff_all on public.expenses;
create policy owner_all on public.expenses for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- ---------- Seed: the AI team ----------
insert into public.agents (id, name, department, description, schedule_text, needs_laptop, sort) values
 ('ceo-brief','CEO Morning Brief','CEO','Top 3 for today, money due, follow-ups, overdue work, content scripts - sent on WhatsApp','Mon-Sat 8:43 AM', true, 10),
 ('sales-followup','Sales Follow-up','Sales','Adds new leads, scores them, Day 1/3/5/7 follow-ups, call reminders','Mon-Sat 10:37 AM', true, 20),
 ('cold-outreach','Cold Outreach','Sales','10 new businesses emailed daily, replies handled, calls booked','Mon-Sat 10:17 AM + 4:17 PM', false, 30),
 ('proposal','Proposal Writer','Sales','Drafts a proposal for a lead from the price list','On request', false, 40),
 ('content-engine','Content Engine','Marketing','Weekly content calendar, reel scripts, captions, ChatGPT design briefs','Mon 9:47 AM + daily', false, 50),
 ('meta-ads','Meta Ads Analyst','Marketing','Daily spend, leads, CPL check with Keep/Fix/Pause verdicts (read-only)','Daily 6:52 PM', true, 60),
 ('ops-client','Operations & Clients','Operations','Client task lists from SOPs, drafts, weekly client updates, client health','Daily + Sat', false, 70),
 ('evening-wrap','Evening Wrap','CEO','What got done, what slipped, tomorrow''s top 3','Mon-Sat 7:22 PM', true, 80),
 ('ceo-review','Saturday CEO Review','CEO','Weekly review of money, sales, delivery, marketing + 3 decisions','Sat 5:46 PM', false, 90),
 ('growth','Growth Report','Growth','Monthly: best services, sources, niche, hiring trigger, 3 bets','1st of month 11:41 AM', false, 100),
 ('dispatcher','Job Dispatcher','CEO','Picks up "Run now" and tasks you give from the app','Every hour 9 AM-9 PM', false, 5)
on conflict (id) do nothing;
