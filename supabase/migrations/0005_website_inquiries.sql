-- Website inquiries become CRM leads.
--
-- Run in the Supabase SQL Editor AFTER 0003_employee_access.sql. Safe to re-run.
--
-- Visitors aren't signed in and still can't read or write any table. They can
-- only call submit_inquiry(), which checks the input and files one new lead.

alter table public.leads add column if not exists message text;

create or replace function public.submit_inquiry(
  contact_name text,
  contact_email text,
  inquiry text,
  business text default '',
  contact_phone text default '',
  topic text default ''
)
returns void language plpgsql security definer set search_path = public
as $$
declare
  v_name text := left(trim(coalesce(contact_name, '')), 120);
  v_email text := lower(left(trim(coalesce(contact_email, '')), 200));
  v_business text := left(trim(coalesce(business, '')), 160);
  v_phone text := left(trim(coalesce(contact_phone, '')), 40);
  v_topic text := left(trim(coalesce(topic, '')), 80);
  v_message text := trim(coalesce(inquiry, ''));
begin
  if v_name = '' then raise exception 'Enter your name.'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email address.'; end if;
  if v_message = '' then raise exception 'Tell us a little about your project.'; end if;
  if length(v_message) > 4000 then raise exception 'Please keep your message under 4,000 characters.'; end if;

  -- One at a time, so a burst of requests can't all slip under the limits.
  perform pg_advisory_xact_lock(hashtext('submit_inquiry'));
  if (select count(*) from public.leads
      where source = 'Website Inquiry' and email = v_email and created_at > now() - interval '1 day') >= 3 then
    raise exception 'We already have your inquiry and will reply soon.';
  end if;
  if (select count(*) from public.leads
      where source = 'Website Inquiry' and created_at > now() - interval '1 hour') >= 40 then
    raise exception 'We are receiving a lot of inquiries right now. Please try again in an hour.';
  end if;

  insert into public.leads (name, company, email, phone, source, priority, message)
  values (
    v_name, coalesce(nullif(v_business, ''), v_name), v_email, v_phone, 'Website Inquiry', 'High',
    case when v_topic = '' then v_message else format(E'Interested in: %s\n\n%s', v_topic, v_message) end
  );
  insert into public.activity (type, message, actor)
  values ('lead', format('New website inquiry: %s', coalesce(nullif(v_business, ''), v_name)), 'Website');
end;
$$;

revoke execute on function public.submit_inquiry(text, text, text, text, text, text) from public;
grant execute on function public.submit_inquiry(text, text, text, text, text, text) to anon, authenticated;
