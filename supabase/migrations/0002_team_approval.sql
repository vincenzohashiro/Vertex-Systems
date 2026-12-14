-- Approval-gated registration.
--
-- Run in the Supabase SQL Editor (SQL Editor -> New query -> paste -> Run)
-- AFTER 0001_crm.sql, and follow it with 0003_employee_access.sql, which
-- replaces the "first account becomes admin" rule below. If you ever re-run
-- this file, re-run 0003 after it.
--
-- Problem this solves: the site is public and the anon key is public by
-- design, so if anyone can sign up and instantly read/write every lead and
-- customer, "add registration" would undo the whole point of Row Level
-- Security. This adds a team_members table: signing up creates an account
-- with zero CRM access until an already-approved teammate approves them.
-- The very first person to ever register becomes the founding admin
-- automatically (see the trigger below) so there's no chicken-and-egg
-- bootstrap problem.

create table if not exists public.team_members (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text not null,
  status       text not null default 'pending' check (status in ('pending', 'approved')),
  created_at   timestamptz not null default now(),
  approved_at  timestamptz
);

alter table public.team_members enable row level security;

-- security definer: evaluates against the real table, not the caller's RLS
-- view of it, which is what lets both the bootstrap trigger and the CRM
-- table policies below check "is this caller approved?" without recursion.
create or replace function public.is_approved_member(uid uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.team_members where id = uid and status = 'approved');
$$;

-- Forces the row's status server-side on every insert, ignoring whatever the
-- client sent: the table's first-ever row is auto-approved (founding admin),
-- every row after that starts pending no matter what.
create or replace function public.team_members_set_initial_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.team_members) then
    new.status := 'approved';
    new.approved_at := now();
  else
    new.status := 'pending';
    new.approved_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists team_members_initial_status on public.team_members;
create trigger team_members_initial_status
  before insert on public.team_members
  for each row execute function public.team_members_set_initial_status();

drop policy if exists "self insert" on public.team_members;
create policy "self insert" on public.team_members
  for insert to authenticated
  with check (id = auth.uid());

drop policy if exists "read own or approved read all" on public.team_members;
create policy "read own or approved read all" on public.team_members
  for select to authenticated
  using (id = auth.uid() or public.is_approved_member(auth.uid()));

drop policy if exists "approved can update" on public.team_members;
create policy "approved can update" on public.team_members
  for update to authenticated
  using (public.is_approved_member(auth.uid()))
  with check (true);

drop policy if exists "approved can delete" on public.team_members;
create policy "approved can delete" on public.team_members
  for delete to authenticated
  using (public.is_approved_member(auth.uid()));

-- Tighten the 6 CRM tables: "signed in" is no longer enough, "approved" is.
do $$
declare
  t text;
begin
  foreach t in array array['leads', 'customers', 'appointments', 'tasks', 'notes', 'activity']
  loop
    execute format('drop policy if exists "team access" on public.%I', t);
    execute format(
      'create policy "team access" on public.%I for all to authenticated using (public.is_approved_member(auth.uid())) with check (public.is_approved_member(auth.uid()))',
      t
    );
  end loop;
end $$;
