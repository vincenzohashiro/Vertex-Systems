-- 0007: refuse duplicate leads.
-- Run after 0006. Safe to re-run.
--
-- A lead typed in by a teammate is refused when an existing lead has the same
-- email, contact number (last 10 digits), website, or business name in the
-- same place (or with no place given). Website inquiries (submit_inquiry) and
-- the prospect finder (service role) are not checked: an existing lead may
-- write in again, and the finder has its own place_id check.
-- The Add Lead page runs the same rules (src/lib/duplicates.ts) to warn as
-- people type; keep the two in step.

create or replace function public.lead_norm_name(value text)
returns text language sql immutable set search_path = public as $$
  select trim(regexp_replace(
    regexp_replace(
      regexp_replace(lower(coalesce(value, '')), '[^a-z0-9]+', ' ', 'g'),
      '\m(the|inc|incorporated|corp|corporation|co|company|ltd|limited|llc|opc|enterprise|enterprises|trading)\M', ' ', 'g'),
    '\s+', ' ', 'g'))
$$;

create or replace function public.lead_norm_email(value text)
returns text language sql immutable set search_path = public as $$
  select lower(trim(coalesce(value, '')))
$$;

create or replace function public.lead_norm_phone(value text)
returns text language sql immutable set search_path = public as $$
  select case when length(d) >= 7 then right(d, 10) else '' end
  from (select regexp_replace(coalesce(value, ''), '\D', '', 'g') as d) digits
$$;

create or replace function public.lead_norm_site(value text)
returns text language plpgsql immutable set search_path = public as $$
declare
  bare text := regexp_replace(regexp_replace(lower(trim(coalesce(value, ''))), '^[a-z]+://', ''), '^www\.', '');
  parts text[] := regexp_split_to_array(bare, '[/?#]');
  host text := coalesce(parts[1], '');
  first_path text := coalesce(parts[2], '');
begin
  -- Map and search links say nothing about which business it is.
  if host = '' or host in ('google.com', 'maps.google.com', 'maps.app.goo.gl', 'goo.gl', 'g.page', 'bit.ly') then
    return '';
  end if;
  -- On these sites the page, not the site, is the business.
  if host in ('facebook.com', 'fb.com', 'm.facebook.com', 'instagram.com', 'linkedin.com', 'tiktok.com',
              'x.com', 'twitter.com', 'linktr.ee', 'shopee.ph', 'lazada.com.ph') then
    return case when first_path = '' then '' else regexp_replace(host, '^m\.', '') || '/' || first_path end;
  end if;
  return host;
end $$;

create or replace function public.leads_reject_duplicate()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  n_name text := public.lead_norm_name(coalesce(nullif(new.company, ''), new.name));
  n_city text := public.lead_norm_name(new.city);
  n_email text := public.lead_norm_email(new.email);
  n_phone text := public.lead_norm_phone(new.phone);
  n_site text := public.lead_norm_site(new.website);
  found public.leads%rowtype;
begin
  -- Only leads typed in by a signed-in teammate.
  if auth.uid() is null then
    return new;
  end if;
  -- One manual insert at a time, so two people can't add the same business at once.
  perform pg_advisory_xact_lock(hashtext('leads_reject_duplicate'));
  select * into found from public.leads l
  where (n_email <> '' and public.lead_norm_email(l.email) = n_email)
     or (n_phone <> '' and public.lead_norm_phone(l.phone) = n_phone)
     or (n_site <> '' and public.lead_norm_site(l.website) = n_site)
     or (n_name <> '' and public.lead_norm_name(coalesce(nullif(l.company, ''), l.name)) = n_name
         and (n_city = '' or public.lead_norm_name(l.city) = '' or public.lead_norm_name(l.city) = n_city))
  order by l.created_at
  limit 1;
  if found.id is not null then
    raise exception 'Already a lead: % (%, added by %). Update that lead instead.',
      coalesce(nullif(found.company, ''), found.name), found.status, coalesce(found.added_by_name, 'the website or finder')
      using errcode = 'unique_violation';
  end if;
  return new;
end $$;

revoke execute on function public.leads_reject_duplicate() from public, anon, authenticated;

drop trigger if exists leads_reject_duplicate on public.leads;
create trigger leads_reject_duplicate before insert on public.leads
  for each row execute function public.leads_reject_duplicate();
