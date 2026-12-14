-- Employee access: roles, names, automatic activity log, lead -> customer.
--
-- Run in the Supabase SQL Editor AFTER 0001_crm.sql and 0002_team_approval.sql.
-- Safe to re-run.
--
-- Replaces 0002's "first account to register becomes admin". The site is
-- public, so a stranger could have won that race. Now EVERY new account starts
-- pending, and the owner makes themselves admin once, from the SQL Editor:
--
--   update public.team_members set status = 'approved', role = 'admin', approved_at = now()
--   where email = 'you@example.com';

-- 1. Names and roles ---------------------------------------------------------

alter table public.team_members add column if not exists full_name text not null default '';
alter table public.team_members add column if not exists role text not null default 'employee';
alter table public.team_members drop constraint if exists team_members_role_check;
alter table public.team_members add constraint team_members_role_check check (role in ('admin', 'employee'));

-- Projects already running 0002: the earliest approved account is the founder.
update public.team_members set role = 'admin'
where id = (select id from public.team_members where status = 'approved' order by created_at limit 1)
  and not exists (select 1 from public.team_members where role = 'admin');

create or replace function public.is_crm_admin(uid uuid)
returns boolean language sql security definer stable set search_path = public
as $$
  select exists (select 1 from public.team_members where id = uid and status = 'approved' and role = 'admin');
$$;

-- Everything that matters is decided here, not by the browser: new rows are
-- always pending employees, and the email is the one the account really uses
-- (otherwise someone could register and display a teammate's address).
create or replace function public.team_members_set_initial_status()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  account record;
begin
  select u.email, u.raw_user_meta_data ->> 'full_name' as full_name into account
  from auth.users u where u.id = new.id;
  new.email := coalesce(account.email, '');
  new.full_name := left(trim(coalesce(account.full_name, '')), 80);
  new.status := 'pending';
  new.role := 'employee';
  new.approved_at := null;
  return new;
end;
$$;

-- Accounts appear on the Team page as soon as they exist, including ones added
-- by hand in the Supabase dashboard.
create or replace function public.handle_new_crm_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.team_members (id, email) values (new.id, coalesce(new.email, '')) on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_crm on auth.users;
create trigger on_auth_user_created_crm after insert on auth.users
  for each row execute function public.handle_new_crm_user();

insert into public.team_members (id, email)
select id, coalesce(email, '') from auth.users on conflict (id) do nothing;

-- Never leave the CRM without an admin.
create or replace function public.team_members_keep_admin()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if old.role = 'admin' and old.status = 'approved'
    and (tg_op = 'DELETE' or new.role <> 'admin' or new.status <> 'approved')
    and not exists (
      select 1 from public.team_members where id <> old.id and role = 'admin' and status = 'approved'
    )
  then
    raise exception 'The CRM needs at least one admin. Make someone else an admin first.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
drop trigger if exists team_members_keep_admin on public.team_members;
create trigger team_members_keep_admin before update or delete on public.team_members
  for each row execute function public.team_members_keep_admin();

-- Only admins manage accounts.
drop policy if exists "approved can update" on public.team_members;
drop policy if exists "approved can delete" on public.team_members;
drop policy if exists "admin can update" on public.team_members;
drop policy if exists "admin can delete" on public.team_members;
create policy "admin can update" on public.team_members for update to authenticated
  using (public.is_crm_admin(auth.uid())) with check (public.is_crm_admin(auth.uid()));
create policy "admin can delete" on public.team_members for delete to authenticated
  using (public.is_crm_admin(auth.uid()));

-- Employees can change their own display name and nothing else on their row.
-- Leads, tasks and notes store people by name, so those follow the rename.
-- Names must be unique, or taking a teammate's name would take their work too.
create or replace function public.set_my_crm_name(new_name text)
returns void language plpgsql security definer set search_path = public
as $$
declare
  old_label text;
  clean text := left(trim(coalesce(new_name, '')), 80);
begin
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
  -- Skip this if two people share the old name: there's no telling whose is whose.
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

-- 2. Leads become customers --------------------------------------------------

alter table public.leads drop constraint if exists leads_status_check;
alter table public.leads add constraint leads_status_check
  check (status in ('New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost'));

-- Unique, so one lead can't be turned into two customers.
alter table public.customers add column if not exists lead_id text unique references public.leads(id) on delete set null;

create or replace function public.convert_lead(lead text)
returns void language plpgsql security invoker set search_path = public
as $$
declare
  source public.leads;
begin
  select * into source from public.leads where id = lead for update;
  if not found then raise exception 'That lead no longer exists.'; end if;
  if exists (select 1 from public.customers where lead_id = lead) then
    raise exception 'This lead is already a customer.';
  end if;
  insert into public.customers (name, company, email, phone, lead_id)
  values (source.name, source.company, source.email, source.phone, source.id);
  update public.leads set status = 'Won', updated_at = now() where id = lead;
end;
$$;

-- 3. Who can do what ---------------------------------------------------------
-- Approved employees read, add and edit everything. Deleting leads and
-- customers is admin-only, because it can't be undone.

do $$
declare
  t text;
begin
  foreach t in array array['leads', 'customers', 'appointments', 'tasks', 'notes', 'activity']
  loop
    execute format('drop policy if exists "team access" on public.%I', t);
    execute format('drop policy if exists "team read" on public.%I', t);
    execute format('drop policy if exists "team add" on public.%I', t);
    execute format('drop policy if exists "team edit" on public.%I', t);
    execute format('drop policy if exists "team delete" on public.%I', t);
    execute format('create policy "team read" on public.%I for select to authenticated using (public.is_approved_member(auth.uid()))', t);

    -- The activity log is written by the triggers below and can't be edited.
    continue when t = 'activity';

    execute format('create policy "team add" on public.%I for insert to authenticated with check (public.is_approved_member(auth.uid()))', t);
    execute format('create policy "team edit" on public.%I for update to authenticated using (public.is_approved_member(auth.uid())) with check (public.is_approved_member(auth.uid()))', t);
    execute format(
      'create policy "team delete" on public.%I for delete to authenticated using (public.%I(auth.uid()))',
      t, case when t in ('leads', 'customers') then 'is_crm_admin' else 'is_approved_member' end
    );
  end loop;
end $$;

-- 4. Activity log ------------------------------------------------------------

create or replace function public.log_crm_activity()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  who text;
  kind text;
  label text;
  msg text;
  row_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  row_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  rec jsonb := coalesce(row_new, row_old);
begin
  -- No signed-in person: the prospect finder (which logs its own summary) or
  -- someone working in the Supabase dashboard.
  if auth.uid() is null or current_setting('crm.skip_activity', true) = 'on' then return null; end if;

  select coalesce(nullif(full_name, ''), email) into who from public.team_members where id = auth.uid();
  kind := case tg_table_name
    when 'leads' then 'lead' when 'customers' then 'customer' when 'tasks' then 'task'
    when 'notes' then 'note' else 'appointment' end;
  label := case when tg_table_name in ('leads', 'customers')
    then coalesce(nullif(rec ->> 'company', ''), rec ->> 'name') else rec ->> 'title' end;

  if tg_op = 'INSERT' then
    msg := format('Added %s: %s', kind, label);
  elsif tg_op = 'DELETE' then
    msg := format('Deleted %s: %s', kind, label);
  elsif tg_table_name = 'leads' and row_old ->> 'status' <> row_new ->> 'status' then
    msg := format('Moved %s to %s', label, row_new ->> 'status');
    if row_new ->> 'status' = 'Won' then kind := 'deal'; end if;
  elsif tg_table_name = 'leads' and row_old ->> 'owner' <> row_new ->> 'owner' then
    msg := case when row_new ->> 'owner' = '' then format('Unassigned %s', label)
      else format('Assigned %s to %s', label, row_new ->> 'owner') end;
  elsif tg_table_name = 'leads' and row_old ->> 'contacted_at' is distinct from row_new ->> 'contacted_at' then
    msg := format('Contacted %s', label);
  elsif tg_table_name = 'customers' and row_old ->> 'health' <> row_new ->> 'health' then
    msg := format('Marked %s as %s', label, row_new ->> 'health');
  elsif tg_table_name = 'tasks' and row_old ->> 'done' <> row_new ->> 'done' then
    msg := format(case when new.done then 'Completed task: %s' else 'Reopened task: %s' end, label);
  else
    return null; -- small edits would only be noise
  end if;

  insert into public.activity (type, message, actor) values (kind, msg, coalesce(who, 'Unknown'));
  return null;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['leads', 'customers', 'appointments', 'tasks', 'notes']
  loop
    execute format('drop trigger if exists log_crm_activity on public.%I', t);
    execute format('create trigger log_crm_activity after insert or update or delete on public.%I for each row execute function public.log_crm_activity()', t);
  end loop;

  -- Lets the Team page update live.
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'team_members'
  ) then
    alter publication supabase_realtime add table public.team_members;
  end if;
end $$;

-- 5. Signed-out visitors can't call any of these -----------------------------

revoke execute on function
  public.is_approved_member(uuid), public.is_crm_admin(uuid),
  public.set_my_crm_name(text), public.convert_lead(text)
from public, anon;
grant execute on function
  public.is_approved_member(uuid), public.is_crm_admin(uuid),
  public.set_my_crm_name(text), public.convert_lead(text)
to authenticated;
