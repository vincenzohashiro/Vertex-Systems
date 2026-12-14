-- Employee time tracker.
--
-- Run in the Supabase SQL Editor AFTER 0003_employee_access.sql. Safe to re-run.
--
-- Employees clock in and out through the two functions below, which use the
-- database's clock, and see only their own hours. Admins see everyone's and
-- can add, correct or delete entries; a corrected entry says who changed it.

create table if not exists public.time_entries (
  id           uuid primary key default gen_random_uuid(),
  -- Hours outlive the account: person_name remains if the member is removed.
  user_id      uuid references public.team_members(id) on delete set null,
  person_name  text not null default '',
  started_at   timestamptz not null default now(),
  ended_at     timestamptz,                         -- null while the timer runs
  note         text not null default '' check (length(note) <= 500),
  edited_by    text,
  created_at   timestamptz not null default now(),
  constraint time_entries_order check (ended_at is null or ended_at > started_at)
);

create index if not exists time_entries_started_idx on public.time_entries (started_at desc);
create unique index if not exists time_entries_one_running on public.time_entries (user_id) where ended_at is null;

-- Fills in the name, and marks any change not made by clocking in or out.
create or replace function public.time_entries_stamp()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' or (new.user_id is not null and new.user_id is distinct from old.user_id) then
    select coalesce(nullif(full_name, ''), email) into new.person_name from public.team_members where id = new.user_id;
    new.person_name := coalesce(new.person_name, '');
  end if;
  if auth.uid() is not null and coalesce(current_setting('crm.clock', true), '') <> 'on' then
    select coalesce(nullif(full_name, ''), email) into new.edited_by from public.team_members where id = auth.uid();
  end if;
  return new;
end;
$$;
drop trigger if exists time_entries_stamp on public.time_entries;
-- Not on user_id being cleared: that's an account being removed, not a correction.
create trigger time_entries_stamp before insert or update of user_id, started_at, ended_at, note on public.time_entries
  for each row execute function public.time_entries_stamp();

create or replace function public.clock_in(work_note text default '')
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_approved_member(auth.uid()) then raise exception 'Your account has not been approved yet.'; end if;
  if exists (select 1 from public.time_entries where user_id = auth.uid() and ended_at is null) then
    raise exception 'You are already clocked in.';
  end if;
  perform set_config('crm.clock', 'on', true);
  insert into public.time_entries (user_id, note) values (auth.uid(), left(trim(coalesce(work_note, '')), 500));
  perform set_config('crm.clock', '', true);
end;
$$;

create or replace function public.clock_out(work_note text default null)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_approved_member(auth.uid()) then raise exception 'Your account has not been approved yet.'; end if;
  perform set_config('crm.clock', 'on', true);
  update public.time_entries
  set ended_at = greatest(now(), started_at + interval '1 second'),
      note = coalesce(left(trim(work_note), 500), note)
  where user_id = auth.uid() and ended_at is null;
  if not found then raise exception 'You are not clocked in.'; end if;
  perform set_config('crm.clock', '', true);
end;
$$;

alter table public.time_entries enable row level security;
drop policy if exists "own or admin read" on public.time_entries;
drop policy if exists "admin add" on public.time_entries;
drop policy if exists "admin edit" on public.time_entries;
drop policy if exists "admin delete" on public.time_entries;
create policy "own or admin read" on public.time_entries for select to authenticated
  using (public.is_approved_member(auth.uid()) and (user_id = auth.uid() or public.is_crm_admin(auth.uid())));
create policy "admin add" on public.time_entries for insert to authenticated
  with check (public.is_crm_admin(auth.uid()));
create policy "admin edit" on public.time_entries for update to authenticated
  using (public.is_crm_admin(auth.uid())) with check (public.is_crm_admin(auth.uid()));
create policy "admin delete" on public.time_entries for delete to authenticated
  using (public.is_crm_admin(auth.uid()));

revoke execute on function public.clock_in(text), public.clock_out(text) from public, anon;
grant execute on function public.clock_in(text), public.clock_out(text) to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'time_entries'
  ) then
    alter publication supabase_realtime add table public.time_entries;
  end if;
end $$;
