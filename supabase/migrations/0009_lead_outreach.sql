-- Email outreach on leads: who emailed a lead and when, the follow-up queue,
-- and who on the team has already looked at a lead.
--
-- Run in the Supabase SQL Editor AFTER 0008_two_step.sql. Safe to re-run.
--
-- How it works
--  * Someone opens a lead: mark_lead_seen() remembers that they saw it.
--  * They send the email from their own mailbox, then press "Mark as emailed":
--    mark_lead_emailed() logs it in lead_emails, moves a New lead to
--    Contacted and writes one line to the activity log.
--  * The Leads page lists leads with no reply by how long ago the last email
--    went out (5 days, 12 days, 2 weeks, 1 month). Sending a follow-up marks
--    another email and starts the clock again.
--  * "They replied" (mark_lead_replied) takes the lead out of the queue.
--
-- The counts on leads (emails_sent, last_emailed_at...) are copies kept by
-- these functions so the Leads page loads in one request. Only the functions
-- can change them; a normal edit to a lead leaves them as they are.

-- 1. Tables ------------------------------------------------------------------

alter table public.leads add column if not exists emails_sent integer not null default 0;
alter table public.leads add column if not exists last_emailed_at timestamptz;
alter table public.leads add column if not exists last_emailed_by_name text;
alter table public.leads add column if not exists replied_at timestamptz;

create index if not exists leads_last_emailed_at_idx on public.leads (last_emailed_at);

create table if not exists public.lead_emails (
  id          uuid primary key default gen_random_uuid(),
  lead_id     text not null references public.leads(id) on delete cascade,
  sent_by     uuid,              -- team_members.id
  sent_by_name text not null default '',
  kind        text not null check (kind in ('first', 'follow_up')),
  sent_at     timestamptz not null default now()
);

create index if not exists lead_emails_lead_idx on public.lead_emails (lead_id, sent_at desc);

create table if not exists public.lead_views (
  lead_id     text not null references public.leads(id) on delete cascade,
  member_id   uuid not null,
  member_name text not null default '',
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  primary key (lead_id, member_id)
);

-- The team can read both; only the functions below write to them.
alter table public.lead_emails enable row level security;
alter table public.lead_views enable row level security;

drop policy if exists "team read" on public.lead_emails;
create policy "team read" on public.lead_emails for select to authenticated using (public.is_approved_member(auth.uid()));
drop policy if exists "team read" on public.lead_views;
create policy "team read" on public.lead_views for select to authenticated using (public.is_approved_member(auth.uid()));

-- 2. Keep the copies on leads in the functions' hands -------------------------

create or replace function public.leads_keep_outreach()
returns trigger language plpgsql as $$
begin
  if current_setting('crm.outreach', true) is distinct from 'on' then
    new.emails_sent := old.emails_sent;
    new.last_emailed_at := old.last_emailed_at;
    new.last_emailed_by_name := old.last_emailed_by_name;
    new.replied_at := old.replied_at;
  end if;
  return new;
end;
$$;

drop trigger if exists leads_keep_outreach on public.leads;
create trigger leads_keep_outreach before update on public.leads
  for each row execute function public.leads_keep_outreach();

-- Recounts a lead's outreach from lead_emails. Called by the functions below.
create or replace function public.lead_outreach_recount(lead text)
returns void language plpgsql security definer set search_path = public as $$
declare
  latest public.lead_emails;
  total integer;
begin
  select count(*) into total from public.lead_emails where lead_id = lead;
  select * into latest from public.lead_emails where lead_id = lead order by sent_at desc limit 1;
  perform set_config('crm.outreach', 'on', true);
  update public.leads
     set emails_sent = total,
         last_emailed_at = latest.sent_at,
         last_emailed_by_name = latest.sent_by_name
   where id = lead;
  perform set_config('crm.outreach', '', true);
end;
$$;
revoke execute on function public.lead_outreach_recount(text) from public, anon, authenticated;

-- 3. What the Leads page calls ------------------------------------------------

create or replace function public.mark_lead_seen(lead text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_approved_member(auth.uid()) then raise exception 'Not allowed.'; end if;
  insert into public.lead_views (lead_id, member_id, member_name)
  values (lead, auth.uid(), coalesce(public.crm_member_label(auth.uid()), ''))
  on conflict (lead_id, member_id)
  do update set last_seen = now(), member_name = excluded.member_name;
end;
$$;

create or replace function public.mark_lead_emailed(lead text)
returns void language plpgsql security definer set search_path = public as $$
declare
  target public.leads;
  who text := coalesce(public.crm_member_label(auth.uid()), 'Unknown');
  label text;
  nth integer;
begin
  if not public.is_approved_member(auth.uid()) then raise exception 'Not allowed.'; end if;
  select * into target from public.leads where id = lead for update;
  if not found then raise exception 'That lead no longer exists.'; end if;

  -- A double click shouldn't log two emails.
  if exists (
    select 1 from public.lead_emails
    where lead_id = lead and sent_by = auth.uid() and sent_at > now() - interval '1 minute'
  ) then
    return;
  end if;

  nth := target.emails_sent;
  insert into public.lead_emails (lead_id, sent_by, sent_by_name, kind)
  values (lead, auth.uid(), who, case when nth = 0 then 'first' else 'follow_up' end);

  -- Our own activity line below says it better than the generic triggers would.
  perform set_config('crm.skip_activity', 'on', true);
  perform set_config('crm.outreach', 'on', true);
  update public.leads
     set status = case when status = 'New' then 'Contacted' else status end,
         contacted_at = now(),
         replied_at = null,
         updated_at = now()
   where id = lead;
  perform set_config('crm.outreach', '', true);
  perform set_config('crm.skip_activity', '', true);
  perform public.lead_outreach_recount(lead);

  insert into public.lead_views (lead_id, member_id, member_name)
  values (lead, auth.uid(), who)
  on conflict (lead_id, member_id) do update set last_seen = now();

  label := coalesce(nullif(target.company, ''), target.name);
  insert into public.activity (type, message, actor)
  values ('lead', case when nth = 0 then format('Emailed %s', label) else format('Sent follow-up %s to %s', nth, label) end, who);
end;
$$;

-- Takes back the most recent email, for a wrong click. Only the person who
-- marked it, or an admin.
create or replace function public.undo_lead_email(lead text)
returns void language plpgsql security definer set search_path = public as $$
declare
  latest public.lead_emails;
  target public.leads;
begin
  if not public.is_approved_member(auth.uid()) then raise exception 'Not allowed.'; end if;
  select * into latest from public.lead_emails where lead_id = lead order by sent_at desc limit 1;
  if not found then return; end if;
  if latest.sent_by is distinct from auth.uid() and not public.is_crm_admin(auth.uid()) then
    raise exception 'Only % or an admin can take back that email.', latest.sent_by_name;
  end if;
  delete from public.lead_emails where id = latest.id;
  perform public.lead_outreach_recount(lead);

  select * into target from public.leads where id = lead;
  insert into public.activity (type, message, actor)
  values ('lead', format('Took back an email to %s', coalesce(nullif(target.company, ''), target.name)),
          coalesce(public.crm_member_label(auth.uid()), 'Unknown'));
end;
$$;

create or replace function public.mark_lead_replied(lead text, replied boolean default true)
returns void language plpgsql security definer set search_path = public as $$
declare
  target public.leads;
begin
  if not public.is_approved_member(auth.uid()) then raise exception 'Not allowed.'; end if;
  select * into target from public.leads where id = lead for update;
  if not found then raise exception 'That lead no longer exists.'; end if;

  perform set_config('crm.outreach', 'on', true);
  update public.leads set replied_at = case when replied then now() end, updated_at = now() where id = lead;
  perform set_config('crm.outreach', '', true);

  insert into public.activity (type, message, actor)
  values ('lead',
          format(case when replied then '%s replied' else 'Marked %s as not replied yet' end, coalesce(nullif(target.company, ''), target.name)),
          coalesce(public.crm_member_label(auth.uid()), 'Unknown'));
end;
$$;

revoke execute on function public.mark_lead_seen(text) from public, anon;
revoke execute on function public.mark_lead_emailed(text) from public, anon;
revoke execute on function public.undo_lead_email(text) from public, anon;
revoke execute on function public.mark_lead_replied(text, boolean) from public, anon;
grant execute on function public.mark_lead_seen(text) to authenticated;
grant execute on function public.mark_lead_emailed(text) to authenticated;
grant execute on function public.undo_lead_email(text) to authenticated;
grant execute on function public.mark_lead_replied(text, boolean) to authenticated;
