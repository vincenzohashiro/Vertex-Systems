-- 0006: research details on leads, filled in on the Add Lead page, and who
-- added each lead (for commission). Also the currency each customer is billed in.
-- Run after 0005. Safe to re-run. Industry is stored in the existing "niche"
-- column, the lead score in "prospect_score" (0 to 15).

alter table public.leads add column if not exists business_needs jsonb;       -- ["Online booking", ...]
alter table public.leads add column if not exists recommended_services jsonb; -- ["Web development", ...]
alter table public.leads add column if not exists research_sources jsonb;     -- ["Google Maps", ...]
alter table public.leads add column if not exists research_notes text;        -- links and notes

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'leads_research_lists') then
    alter table public.leads add constraint leads_research_lists check (
      (business_needs is null or (jsonb_typeof(business_needs) = 'array' and jsonb_array_length(business_needs) <= 40))
      and (recommended_services is null or (jsonb_typeof(recommended_services) = 'array' and jsonb_array_length(recommended_services) <= 40))
      and (research_sources is null or (jsonb_typeof(research_sources) = 'array' and jsonb_array_length(research_sources) <= 40))
      and (research_notes is null or length(research_notes) <= 4000)
    );
  end if;
end $$;

-- Who added each lead, for commission. The database fills this in from the
-- signed-in account: whatever the browser sends is ignored. Employees can't
-- change it afterwards; admins can, to correct a mistake. Leads from the
-- website form or the prospect finder have nobody here.

alter table public.leads add column if not exists added_by uuid;       -- team_members.id
alter table public.leads add column if not exists added_by_name text;  -- kept if the account is removed

create index if not exists leads_added_by_idx on public.leads (added_by);

create or replace function public.crm_member_label(uid uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(full_name, ''), email) from public.team_members where id = uid;
$$;
revoke execute on function public.crm_member_label(uuid) from public, anon, authenticated;

create or replace function public.leads_stamp_added_by()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.added_by := auth.uid();
    new.added_by_name := public.crm_member_label(auth.uid());
    return new;
  end if;
  if new.added_by is distinct from old.added_by and not coalesce(public.is_crm_admin(auth.uid()), false) then
    new.added_by := old.added_by;
  end if;
  -- Always the person's current name; the old one only if the account is gone.
  new.added_by_name := case
    when new.added_by is null then null
    else coalesce(public.crm_member_label(new.added_by),
                  case when new.added_by is not distinct from old.added_by then old.added_by_name end)
  end;
  return new;
end $$;

drop trigger if exists leads_stamp_added_by on public.leads;
create trigger leads_stamp_added_by before insert or update on public.leads
  for each row execute function public.leads_stamp_added_by();

-- A renamed teammate keeps their name on the leads they added.
create or replace function public.team_members_rename_added_by()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(nullif(new.full_name, ''), new.email) is distinct from coalesce(nullif(old.full_name, ''), old.email) then
    update public.leads set added_by_name = coalesce(nullif(new.full_name, ''), new.email) where added_by = new.id;
  end if;
  return new;
end $$;

drop trigger if exists team_members_rename_added_by on public.team_members;
create trigger team_members_rename_added_by after update on public.team_members
  for each row execute function public.team_members_rename_added_by();

-- Customers billed in pesos, US dollars or euros ---------------------------
-- Existing customers stay in pesos. Totals are shown per currency, never converted.
alter table public.customers add column if not exists currency text not null default 'PHP';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'customers_currency') then
    alter table public.customers add constraint customers_currency check (currency in ('PHP', 'USD', 'EUR'));
  end if;
end $$;
