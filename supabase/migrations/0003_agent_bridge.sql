-- Bridge so agents that write to Google Sheets also show up in the app.
-- A Google Apps Script calls public.ingest() with a secret token.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.settings (key text primary key, value text not null);
insert into private.settings values ('ingest_token', 'REPLACE_WITH_SECRET_TOKEN')
  on conflict (key) do update set value = excluded.value;

-- Agents that already run as Claude scheduled tasks
insert into public.agents (id, name, department, description, schedule_text, enabled, schedule_status, trigger_id, sort) values
 ('task-check', 'Daily Task Check', 'CEO', 'Morning list of overdue/due tasks, sales follow-ups and top 3 priorities.', 'Daily 8:55 AM', true, 'scheduled', 'trig_019Tt1HE765otL14PqXXbpAi', 15),
 ('seo-ranking', 'Weekly Pune Ranking Check', 'Growth', 'Reads Search Console rankings for 10 Pune keywords and suggests fixes.', 'Mon 9:34 AM', true, 'scheduled', 'trig_01P3ttK6Y9moB1jfV3pcqmcx', 95)
on conflict (id) do update set enabled = excluded.enabled, schedule_status = excluded.schedule_status, trigger_id = excluded.trigger_id, schedule_text = excluded.schedule_text;
update public.agents set enabled = true, schedule_status = 'scheduled', trigger_id = 'trig_01AaGAacaTvrGUFtwJEKse6W', schedule_text = 'Mon-Sat 10:17 AM + 4:17 PM' where id = 'cold-outreach';

create or replace function public.ingest(p_token text, p_kind text, p_data jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  good boolean;
  r jsonb;
  n int := 0;
  skipped int := 0;
  st text;
begin
  select value = p_token into good from private.settings where key = 'ingest_token';
  if not coalesce(good, false) then
    raise exception 'bad token';
  end if;

  if p_kind = 'run' then
    for r in select * from jsonb_array_elements(p_data) loop
      if not exists (select 1 from agents where id = r->>'agent_id') then
        skipped := skipped + 1; continue;
      end if;
      st := coalesce(nullif(r->>'status', ''), 'success');
      if st not in ('running','success','partial','failed','skipped') then st := 'success'; end if;
      insert into agent_runs (agent_id, started_at, finished_at, status, summary, items_done, error)
      values (r->>'agent_id', coalesce(nullif(r->>'started_at','')::timestamptz, now()), now(), st,
              left(r->>'summary', 500), coalesce(nullif(r->>'items_done','')::int, 0),
              case when st = 'failed' then left(r->>'summary', 500) end);
      n := n + 1;
    end loop;

  elsif p_kind = 'lead' then
    for r in select * from jsonb_array_elements(p_data) loop
      if coalesce(r->>'code','') = '' then skipped := skipped + 1; continue; end if;
      st := coalesce(nullif(r->>'stage',''), 'New Lead');
      if st not in ('New Lead','RNR','Connected','Qualified','Discovery Call','Prospect','Proposal','Negotiation','Closed Won','Lost','Junk') then st := 'New Lead'; end if;
      if exists (select 1 from leads where code = r->>'code') then
        -- only touch a lead that is the same business (codes from two sheets could clash)
        update leads set
          stage = st,
          next_follow_up = coalesce(nullif(r->>'next_follow_up','')::date, next_follow_up),
          latest_remark = coalesce(nullif(r->>'notes',''), latest_remark),
          phone = coalesce(phone, nullif(r->>'phone','')),
          updated_at = now()
        where code = r->>'code'
          and lower(coalesce(business, name)) = lower(coalesce(nullif(r->>'business',''), nullif(r->>'name','')));
        if found then n := n + 1; else skipped := skipped + 1; end if;
      else
        insert into leads (code, name, business, phone, email, service, source, stage, industry, city, lead_date, next_follow_up, next_action, latest_remark)
        values (r->>'code',
                coalesce(nullif(r->>'name',''), nullif(r->>'business',''), 'Lead ' || (r->>'code')),
                nullif(r->>'business',''), nullif(r->>'phone',''), nullif(r->>'email',''),
                nullif(r->>'service',''), coalesce(nullif(r->>'source',''), 'Cold Email (AI Agent)'), st,
                nullif(r->>'industry',''), nullif(r->>'city',''),
                coalesce(nullif(r->>'lead_date','')::date, current_date),
                coalesce(nullif(r->>'next_follow_up','')::date, current_date),
                'Reply to AI cold email - call', nullif(r->>'notes',''));
        n := n + 1;
      end if;
    end loop;
  else
    raise exception 'unknown kind %', p_kind;
  end if;

  return jsonb_build_object('ok', true, 'rows', n, 'skipped', skipped);
end
$$;

revoke all on function public.ingest(text, text, jsonb) from public;
grant execute on function public.ingest(text, text, jsonb) to anon, authenticated;
select 'bridge ready' as result;
