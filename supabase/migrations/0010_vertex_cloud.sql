-- Vertex Cloud employees on the Team page: whose key is in use, on which PC,
-- when they were last seen and how much AI they used today.
--
-- Run in the Supabase SQL Editor AFTER 0009_lead_outreach.sql. Safe to re-run.
--
-- How it works
--  * An admin presses "Connect Garden" on the Team page. The database makes a
--    password, shows it once and keeps only its hash.
--  * Garden (the app on the owner's PC that runs Vertex Cloud's AI) sends the
--    whole list with vertex_cloud_report() and that password.
--  * Admins read it with vertex_cloud_overview().
--
-- Garden isn't signed in to the CRM. Its password works for this one function,
-- which can only replace this list: it can't read anything, here or elsewhere.
-- Employee keys, chats and emails are never sent. Keys are made and removed in
-- Garden only, so a CRM account can't give anyone access to the AI.

create table if not exists public.vertex_cloud_people (
  id            uuid primary key,
  name          text not null,
  pc            text not null default '',
  activated_at  timestamptz,
  last_seen     timestamptz,
  used_today    bigint not null default 0,
  daily_limit   bigint not null default 0,
  refused_at    timestamptz,
  refused_pc    text not null default ''
);

create table if not exists public.vertex_cloud_link (
  only_row       boolean primary key default true check (only_row),
  password_hash  text not null,
  created_at     timestamptz not null default now(),
  reported_at    timestamptz,
  sharing        boolean not null default false
);

-- No policies on purpose: nobody reads or writes these directly, admins
-- included. Only the functions below can.
alter table public.vertex_cloud_people enable row level security;
alter table public.vertex_cloud_link enable row level security;
revoke all on public.vertex_cloud_people, public.vertex_cloud_link from anon, authenticated;

-- A new password for Garden. The old one stops working.
create or replace function public.vertex_cloud_connect()
returns text language plpgsql security definer set search_path = public
as $$
declare
  password text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not public.is_crm_admin(auth.uid()) then raise exception 'Only an admin can connect Garden.'; end if;
  insert into public.vertex_cloud_link (only_row, password_hash)
  values (true, encode(sha256(convert_to(password, 'UTF8')), 'hex'))
  on conflict (only_row) do update
    set password_hash = excluded.password_hash, created_at = now(), reported_at = null, sharing = false;
  return password;
end;
$$;

-- Cancels Garden's password and clears the list.
create or replace function public.vertex_cloud_disconnect()
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_crm_admin(auth.uid()) then raise exception 'Only an admin can disconnect Garden.'; end if;
  delete from public.vertex_cloud_link where only_row;
  delete from public.vertex_cloud_people where true;
end;
$$;

-- Garden sends the full list each time, so people removed there disappear here.
create or replace function public.vertex_cloud_report(garden_password text, is_sharing boolean, people jsonb)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if length(coalesce(garden_password, '')) <> 64 or not exists (
    select 1 from public.vertex_cloud_link
    where password_hash = encode(sha256(convert_to(garden_password, 'UTF8')), 'hex')
  ) then
    raise exception 'Garden is not connected to this CRM.' using errcode = '28000';
  end if;
  if people is null or jsonb_typeof(people) <> 'array' or jsonb_array_length(people) > 200 then
    raise exception 'Unreadable list.';
  end if;

  -- One report at a time.
  perform 1 from public.vertex_cloud_link where only_row for update;
  delete from public.vertex_cloud_people where true;
  insert into public.vertex_cloud_people
    (id, name, pc, activated_at, last_seen, used_today, daily_limit, refused_at, refused_pc)
  select p.id, left(coalesce(p.name, ''), 80), left(coalesce(p.pc, ''), 80), p.activated_at, p.last_seen,
    greatest(coalesce(p.used_today, 0), 0), greatest(coalesce(p.daily_limit, 0), 0), p.refused_at, left(coalesce(p.refused_pc, ''), 80)
  from jsonb_to_recordset(people) as p(
    id uuid, name text, pc text, activated_at timestamptz, last_seen timestamptz,
    used_today bigint, daily_limit bigint, refused_at timestamptz, refused_pc text
  );
  update public.vertex_cloud_link set reported_at = now(), sharing = coalesce(is_sharing, false) where only_row;
end;
$$;

-- For the Team page. Admins only.
create or replace function public.vertex_cloud_overview()
returns jsonb language plpgsql security definer stable set search_path = public
as $$
begin
  if not public.is_crm_admin(auth.uid()) then raise exception 'Only an admin can see this.'; end if;
  return jsonb_build_object(
    'connected', exists (select 1 from public.vertex_cloud_link),
    'reported_at', (select reported_at from public.vertex_cloud_link),
    'sharing', coalesce((select sharing from public.vertex_cloud_link), false),
    'people', coalesce((select jsonb_agg(to_jsonb(p) order by lower(p.name)) from public.vertex_cloud_people p), '[]'::jsonb)
  );
end;
$$;

revoke execute on function
  public.vertex_cloud_connect(), public.vertex_cloud_disconnect(), public.vertex_cloud_overview(),
  public.vertex_cloud_report(text, boolean, jsonb)
from public, anon, authenticated;
grant execute on function
  public.vertex_cloud_connect(), public.vertex_cloud_disconnect(), public.vertex_cloud_overview()
to authenticated;
grant execute on function public.vertex_cloud_report(text, boolean, jsonb) to anon;
