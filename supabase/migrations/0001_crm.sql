-- Vertex Systems CRM schema.
--
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Safe to re-run (everything is "if not exists" / idempotent).
--
-- Security model: this site is public and the anon key ships in the JS bundle,
-- so Row Level Security is ON for every table and only *signed-in* users may
-- read or write. Turn OFF public sign-ups (Authentication -> Providers -> Email
-- -> "Allow new users to sign up") and create the team's logins by hand, so
-- "authenticated" means "someone on the team". The prospect-finder job uses the
-- service-role key, which bypasses RLS and must only live in GitHub secrets.

create table if not exists public.leads (
  id              text primary key default gen_random_uuid()::text,
  name            text not null,
  company         text not null default '',
  email           text not null default '',
  phone           text not null default '',
  status          text not null default 'New'
                    check (status in ('New', 'Contacted', 'Qualified', 'Proposal', 'Lost')),
  source          text not null default '',
  value           numeric not null default 0,
  owner           text not null default '',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz,

  -- Prospect-finder fields (all optional: manually added leads leave them empty)
  place_id        text unique,          -- Google Places id; dedupe key for re-runs
  niche           text,
  city            text,
  website         text,
  address         text,
  prospect_score  integer check (prospect_score between 0 and 15),
  score_breakdown jsonb,                -- [{key,label,points,max,evidence}]
  signals         jsonb,                -- ["No online booking found", ...]
  outreach_angle  text,                 -- draft pitch line, edited by a human before use
  contacted_at    timestamptz,
  next_action     text,
  outcome         text,

  -- Manual entry fields (Add Lead page): how whoever is sourcing leads flags
  -- them for the assistant working the Leads page.
  priority        text check (priority in ('Low', 'Medium', 'High'))
);

create index if not exists leads_prospect_score_idx on public.leads (prospect_score desc nulls last);
create index if not exists leads_created_at_idx on public.leads (created_at desc);

create table if not exists public.customers (
  id            text primary key default gen_random_uuid()::text,
  name          text not null,
  company       text not null default '',
  email         text not null default '',
  phone         text not null default '',
  plan          text not null default 'Starter' check (plan in ('Starter', 'Growth', 'Enterprise')),
  mrr           numeric not null default 0,
  since         date not null default current_date,
  health        text not null default 'Good' check (health in ('Good', 'At Risk', 'Churned')),
  avatar_color  text not null default '#6366f1',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz
);

create table if not exists public.appointments (
  id          text primary key default gen_random_uuid()::text,
  title       text not null,
  with_name   text not null default '',          -- "with" is a reserved word
  type        text not null default 'Call' check (type in ('Call', 'Demo', 'Meeting', 'Follow-up')),
  date        date not null,
  time        text not null default '',
  duration    integer not null default 30,
  location    text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz
);

create table if not exists public.tasks (
  id          text primary key default gen_random_uuid()::text,
  title       text not null,
  related_to  text not null default '',
  priority    text not null default 'Medium' check (priority in ('Low', 'Medium', 'High')),
  due_date    date,
  done        boolean not null default false,
  assignee    text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz
);

create table if not exists public.notes (
  id          text primary key default gen_random_uuid()::text,
  title       text not null,
  body        text not null default '',
  related_to  text not null default '',
  author      text not null default '',
  tags        text[] not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz
);

create table if not exists public.activity (
  id          text primary key default gen_random_uuid()::text,
  type        text not null check (type in ('lead', 'customer', 'task', 'note', 'appointment', 'deal')),
  message     text not null,
  actor       text not null default '',
  "timestamp" timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz
);

create index if not exists activity_timestamp_idx on public.activity ("timestamp" desc);

-- Row Level Security: signed-in team members only.
do $$
declare
  t text;
begin
  foreach t in array array['leads', 'customers', 'appointments', 'tasks', 'notes', 'activity']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "team access" on public.%I', t);
    execute format(
      'create policy "team access" on public.%I for all to authenticated using (true) with check (true)',
      t
    );
  end loop;
end $$;

-- Realtime: lets the CRM pages update live when the finder (or a teammate) adds rows.
do $$
declare
  t text;
begin
  foreach t in array array['leads', 'customers', 'appointments', 'tasks', 'notes', 'activity']
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
