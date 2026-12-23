-- Invoices and payments, so revenue is the money customers actually paid.
--
-- Run in the Supabase SQL Editor AFTER 0010_vertex_cloud.sql. Safe to re-run.
--
-- How it works
--  * An invoice is what a customer was asked to pay: amount, currency, the day
--    it was sent and the day it is due. Its number is filled in automatically.
--  * A payment is money received against one invoice, in that invoice's
--    currency. Customers can pay late and in parts, so an invoice can have
--    several payments. Together they can never come to more than the invoice.
--  * The dashboard counts payments by the day they were received, and shows
--    what is still owed and overdue.
--
-- Approved team members read and add both. Deleting an invoice is admin-only,
-- like deleting a customer. A payment can be deleted by whoever recorded it
-- or by an admin.

create sequence if not exists public.invoice_number_seq;

create table if not exists public.invoices (
  id               text primary key default gen_random_uuid()::text,
  customer_id      text not null references public.customers (id) on delete cascade,
  number           text not null default ('INV-' || to_char(nextval('public.invoice_number_seq'), 'FM0000')),
  amount           numeric not null check (amount > 0 and amount < 1000000000),
  currency         text not null default 'PHP' check (currency in ('PHP', 'USD', 'EUR')),
  issued_on        date not null default current_date,
  due_on           date not null default current_date,
  note             text not null default '' check (length(note) <= 500),
  created_by       uuid default auth.uid(),
  created_by_name  text not null default '',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz,
  constraint invoices_due_after_issue check (due_on >= issued_on),
  constraint invoices_number_length check (length(number) between 1 and 40)
);

create index if not exists invoices_customer on public.invoices (customer_id);
-- An invoice number is used once, so the same PDF can't be imported twice.
create unique index if not exists invoices_number_unique on public.invoices (lower(number));

create table if not exists public.invoice_payments (
  id                text primary key default gen_random_uuid()::text,
  invoice_id        text not null references public.invoices (id) on delete cascade,
  amount            numeric not null check (amount > 0 and amount < 1000000000),
  paid_on           date not null default current_date,
  method            text not null default '' check (length(method) <= 40),
  note              text not null default '' check (length(note) <= 500),
  recorded_by       uuid default auth.uid(),
  recorded_by_name  text not null default '',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz
);

create index if not exists invoice_payments_invoice on public.invoice_payments (invoice_id);
create index if not exists invoice_payments_paid_on on public.invoice_payments (paid_on);

-- 14000 -> "14,000", 207.5 -> "207.50", for messages and the activity log.
create or replace function public.billing_amount(value numeric)
returns text language sql immutable set search_path = public
as $$ select case when value = trunc(value) then to_char(value, 'FM999,999,999,990')
                  else to_char(value, 'FM999,999,999,990.00') end $$;

-- Who made it is filled in by the database, never by the browser.
create or replace function public.billing_stamp()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  who text;
begin
  if auth.uid() is not null then
    select coalesce(nullif(full_name, ''), email) into who from public.team_members where id = auth.uid();
  end if;
  if tg_table_name = 'invoices' then
    if tg_op = 'INSERT' then
      new.created_by := auth.uid();
      new.created_by_name := coalesce(who, '');
    else
      new.created_by := old.created_by;
      new.created_by_name := old.created_by_name;
      new.created_at := old.created_at;
    end if;
  else
    if tg_op = 'INSERT' then
      new.recorded_by := auth.uid();
      new.recorded_by_name := coalesce(who, '');
    else
      new.recorded_by := old.recorded_by;
      new.recorded_by_name := old.recorded_by_name;
      new.created_at := old.created_at;
    end if;
  end if;
  return new;
end;
$$;

-- Payments never add up to more than the invoice, and an invoice can't be
-- lowered below what was already paid. The invoice row is locked first, so two
-- people recording payments at the same moment can't both slip past the check.
create or replace function public.billing_keep_balance()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  inv public.invoices;
  paid numeric;
begin
  if tg_table_name = 'invoice_payments' then
    if tg_op = 'UPDATE' and new.invoice_id <> old.invoice_id then
      raise exception 'A payment can''t be moved to another invoice. Delete it and record it again.'
        using errcode = 'P0001';
    end if;
    select * into inv from public.invoices where id = new.invoice_id for update;
    select coalesce(sum(amount), 0) into paid from public.invoice_payments
      where invoice_id = new.invoice_id and id <> new.id;
    if paid + new.amount > inv.amount then
      raise exception 'That is more than the % still owed on %.',
        public.billing_amount(inv.amount - paid), inv.number
        using errcode = 'P0001';
    end if;
  else
    select coalesce(sum(amount), 0) into paid from public.invoice_payments where invoice_id = new.id;
    if new.amount < paid then
      raise exception 'This invoice already has % paid, so it can''t be lower than that.',
        public.billing_amount(paid)
        using errcode = 'P0001';
    end if;
    if tg_op = 'UPDATE' and new.customer_id <> old.customer_id and paid > 0 then
      raise exception 'This invoice has payments, so it can''t be moved to another customer.'
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

-- One clear line in the activity log for each invoice and payment.
create or replace function public.log_billing_activity()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  who text;
  inv public.invoices;
  cust text;
  rec jsonb := to_jsonb(coalesce(new, old));
  sym text;
  amt text;
  msg text;
  kind text;
begin
  if auth.uid() is null or current_setting('crm.skip_activity', true) = 'on' then return null; end if;
  select coalesce(nullif(full_name, ''), email) into who from public.team_members where id = auth.uid();

  if tg_table_name = 'invoices' then
    inv := coalesce(new, old);
  else
    select * into inv from public.invoices where id = rec ->> 'invoice_id';
    if not found then return null; end if; -- removed along with its invoice
  end if;
  select coalesce(nullif(company, ''), name) into cust from public.customers where id = inv.customer_id;
  if cust is null then return null; end if; -- removed along with its customer

  sym := case inv.currency when 'USD' then '$' when 'EUR' then '€' else '₱' end;
  amt := sym || public.billing_amount((rec ->> 'amount')::numeric);

  if tg_table_name = 'invoices' then
    kind := 'customer';
    if tg_op = 'INSERT' then
      msg := format('Invoiced %s %s (%s)', cust, amt, inv.number);
    elsif tg_op = 'DELETE' then
      msg := format('Deleted invoice %s for %s', inv.number, cust);
    elsif old.amount <> new.amount then
      msg := format('Changed invoice %s for %s to %s', inv.number, cust, amt);
    else
      return null;
    end if;
  else
    kind := 'deal';
    if tg_op = 'INSERT' then
      msg := format('%s paid %s on %s', cust, amt, inv.number);
    elsif tg_op = 'DELETE' then
      msg := format('Removed a %s payment from %s (%s)', amt, cust, inv.number);
    elsif old.amount <> new.amount then
      msg := format('Corrected a payment from %s to %s (%s)', cust, amt, inv.number);
    else
      return null;
    end if;
  end if;

  insert into public.activity (type, message, actor) values (kind, msg, coalesce(who, 'Unknown'));
  return null;
end;
$$;

drop trigger if exists invoices_stamp on public.invoices;
create trigger invoices_stamp before insert or update on public.invoices
  for each row execute function public.billing_stamp();
drop trigger if exists invoice_payments_stamp on public.invoice_payments;
create trigger invoice_payments_stamp before insert or update on public.invoice_payments
  for each row execute function public.billing_stamp();

drop trigger if exists invoices_keep_balance on public.invoices;
create trigger invoices_keep_balance before insert or update on public.invoices
  for each row execute function public.billing_keep_balance();
drop trigger if exists invoice_payments_keep_balance on public.invoice_payments;
create trigger invoice_payments_keep_balance before insert or update on public.invoice_payments
  for each row execute function public.billing_keep_balance();

drop trigger if exists log_billing_activity on public.invoices;
create trigger log_billing_activity after insert or update or delete on public.invoices
  for each row execute function public.log_billing_activity();
drop trigger if exists log_billing_activity on public.invoice_payments;
create trigger log_billing_activity after insert or update or delete on public.invoice_payments
  for each row execute function public.log_billing_activity();

-- Who can do what
alter table public.invoices enable row level security;
alter table public.invoice_payments enable row level security;

drop policy if exists "team read" on public.invoices;
drop policy if exists "team add" on public.invoices;
drop policy if exists "team edit" on public.invoices;
drop policy if exists "admin delete" on public.invoices;
create policy "team read" on public.invoices for select to authenticated
  using (public.is_approved_member(auth.uid()));
create policy "team add" on public.invoices for insert to authenticated
  with check (public.is_approved_member(auth.uid()));
create policy "team edit" on public.invoices for update to authenticated
  using (public.is_approved_member(auth.uid())) with check (public.is_approved_member(auth.uid()));
create policy "admin delete" on public.invoices for delete to authenticated
  using (public.is_crm_admin(auth.uid()));

drop policy if exists "team read" on public.invoice_payments;
drop policy if exists "team add" on public.invoice_payments;
drop policy if exists "team edit" on public.invoice_payments;
drop policy if exists "recorder or admin delete" on public.invoice_payments;
create policy "team read" on public.invoice_payments for select to authenticated
  using (public.is_approved_member(auth.uid()));
create policy "team add" on public.invoice_payments for insert to authenticated
  with check (public.is_approved_member(auth.uid()));
create policy "team edit" on public.invoice_payments for update to authenticated
  using (public.is_approved_member(auth.uid()) and (recorded_by = auth.uid() or public.is_crm_admin(auth.uid())))
  with check (public.is_approved_member(auth.uid()));
create policy "recorder or admin delete" on public.invoice_payments for delete to authenticated
  using (public.is_approved_member(auth.uid()) and (recorded_by = auth.uid() or public.is_crm_admin(auth.uid())));

revoke all on public.invoices, public.invoice_payments from anon;
grant select, insert, update, delete on public.invoices, public.invoice_payments to authenticated;
grant usage on sequence public.invoice_number_seq to authenticated;

revoke execute on function public.billing_amount(numeric), public.billing_stamp(), public.billing_keep_balance(), public.log_billing_activity()
  from public, anon, authenticated;

-- Lets the Customers page and dashboard update live.
do $$
declare
  t text;
begin
  foreach t in array array['invoices', 'invoice_payments']
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
