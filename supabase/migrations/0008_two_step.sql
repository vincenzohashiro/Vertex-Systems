-- Optional two-step verification for the CRM.
--
-- Run in the Supabase SQL Editor AFTER 0007_lead_duplicates.sql. Safe to re-run.
--
-- Nobody has to turn it on. Anyone who does (Team page, "Your account") gets
-- real protection: from then on, their password alone opens nothing. Every CRM
-- table, the clock and the Team page also need a session that passed their
-- authenticator-app code (Supabase marks those sessions "aal2" in the access
-- token). Accounts without it keep working with just the password.
--
-- Lost phone: an admin presses "Reset two-step" on the Team page. If the only
-- admin loses theirs, run this here with their email:
--
--   delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'you@example.com');

-- True when the current request's session is good enough for its account:
-- it passed two-step verification, or the account hasn't turned that on.
-- security definer: it reads auth.mfa_factors, which callers can't.
create or replace function public.crm_session_ok()
returns boolean language sql stable security definer set search_path = public
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    or not exists (select 1 from auth.mfa_factors where user_id = auth.uid() and status = 'verified');
$$;

-- The two checks every CRM rule goes through. When they're asked about the
-- person making the request, that person's session must also be good enough.
-- (Asked about someone else, as triggers do, it's only about their account.)
create or replace function public.is_approved_member(uid uuid)
returns boolean language sql security definer stable set search_path = public
as $$
  select exists (select 1 from public.team_members where id = uid and status = 'approved')
    and (uid is distinct from auth.uid() or public.crm_session_ok());
$$;

create or replace function public.is_crm_admin(uid uuid)
returns boolean language sql security definer stable set search_path = public
as $$
  select exists (select 1 from public.team_members where id = uid and status = 'approved' and role = 'admin')
    and (uid is distinct from auth.uid() or public.crm_session_ok());
$$;

-- Renaming yourself checked the account directly; it follows the same rule.
create or replace function public.set_my_crm_name(new_name text)
returns void language plpgsql security definer set search_path = public
as $$
declare
  old_label text;
  clean text := left(trim(coalesce(new_name, '')), 80);
begin
  if not public.crm_session_ok() then raise exception 'Enter your two-step code first.'; end if;
  if clean = '' then raise exception 'Enter your name.'; end if;
  if exists (
    select 1 from public.team_members
    where id <> auth.uid() and lower(clean) in (lower(full_name), lower(email))
  ) then
    raise exception 'Someone else is already using that name.';
  end if;
  select coalesce(nullif(full_name, ''), email) into old_label
  from public.team_members where id = auth.uid() and status = 'approved';
  if not found then raise exception 'Your account has not been approved yet.'; end if;

  update public.team_members set full_name = clean where id = auth.uid();
  if not exists (
    select 1 from public.team_members
    where id <> auth.uid() and status = 'approved' and coalesce(nullif(full_name, ''), email) = old_label
  ) then
    perform set_config('crm.skip_activity', 'on', true);
    update public.leads set owner = clean where owner = old_label;
    update public.tasks set assignee = clean where assignee = old_label;
    update public.notes set author = clean where author = old_label;
    perform set_config('crm.skip_activity', '', true);
  end if;
end;
$$;

-- For the Team page: who has set up two-step verification. Admins only.
create or replace function public.team_mfa_status()
returns table (member_id uuid, enrolled boolean)
language plpgsql security definer stable set search_path = public
as $$
begin
  if not public.is_crm_admin(auth.uid()) then raise exception 'Only an admin can see this.'; end if;
  return query
    select m.id, exists (
      select 1 from auth.mfa_factors f where f.user_id = m.id and f.status = 'verified'
    )
    from public.team_members m;
end;
$$;

-- Lost or replaced phone: removes the person's authenticator and signs them
-- out everywhere. They can sign in with their password and turn it on again.
create or replace function public.reset_member_mfa(member uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare
  who text;
begin
  if not public.is_crm_admin(auth.uid()) then raise exception 'Only an admin can reset two-step verification.'; end if;
  if member = auth.uid() then raise exception 'Ask another admin to reset yours.'; end if;
  select coalesce(nullif(full_name, ''), email) into who from public.team_members where id = member;
  if not found then raise exception 'That account no longer exists.'; end if;

  delete from auth.mfa_factors where user_id = member;
  delete from auth.sessions where user_id = member;

  insert into public.activity (type, message, actor)
  select 'note', format('Reset two-step verification for %s', who), coalesce(nullif(full_name, ''), email)
  from public.team_members where id = auth.uid();
end;
$$;

revoke execute on function public.crm_session_ok(), public.team_mfa_status(), public.reset_member_mfa(uuid)
from public, anon;
grant execute on function public.crm_session_ok(), public.team_mfa_status(), public.reset_member_mfa(uuid)
to authenticated;
