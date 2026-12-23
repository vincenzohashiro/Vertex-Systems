-- Finance: expenses and other income, for the admin-only Finance page.
--
-- Run in the Supabase SQL Editor AFTER 0011_billing.sql. Safe to re-run.
--
-- Revenue from customers is already recorded as invoice payments
-- (0011_billing.sql). This table holds everything else that moves money:
--  * expenses: software, contractors, ads, fees...
--  * other income: money in that isn't an invoice payment, such as an owner
--    putting money into the business, a refund or interest.
--
-- Only admins can read or change it, and nothing here is written to the
-- activity log, which every team member can read.

create table if not exists public.finance_entries (
  id                text primary key default gen_random_uuid()::text,
  kind              text not null check (kind in ('expense', 'income')),
  entry_date        date not null default current_date,
  amount            numeric not null check (amount > 0 and amount < 1000000000),
  currency          text not null default 'PHP' check (currency in ('PHP', 'USD', 'EUR')),
  category          text not null default 'Other' check (length(category) between 1 and 60),
  description       text not null default '' check (length(description) <= 200),
  method            text not null default '' check (length(method) <= 40),
  note              text not null default '' check (length(note) <= 500),
  recorded_by       uuid default auth.uid(),
  recorded_by_name  text not null default '',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz
);

create index if not exists finance_entries_date on public.finance_entries (entry_date);

-- Who recorded it is filled in by the database, never by the browser.
create or replace function public.finance_stamp()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    new.recorded_by := auth.uid();
    select coalesce(nullif(full_name, ''), email) into new.recorded_by_name from public.team_members where id = auth.uid();
    new.recorded_by_name := coalesce(new.recorded_by_name, '');
  else
    new.recorded_by := old.recorded_by;
    new.recorded_by_name := old.recorded_by_name;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

drop trigger if exists finance_entries_stamp on public.finance_entries;
create trigger finance_entries_stamp before insert or update on public.finance_entries
  for each row execute function public.finance_stamp();

alter table public.finance_entries enable row level security;
drop policy if exists "admin only" on public.finance_entries;
create policy "admin only" on public.finance_entries for all to authenticated
  using (public.is_crm_admin(auth.uid())) with check (public.is_crm_admin(auth.uid()));

revoke all on public.finance_entries from anon;
grant select, insert, update, delete on public.finance_entries to authenticated;
revoke execute on function public.finance_stamp() from public, anon, authenticated;

-- Lets the Finance page update live (Realtime still applies the policy above).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'finance_entries'
  ) then
    alter publication supabase_realtime add table public.finance_entries;
  end if;
end $$;
