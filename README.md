# Vertex Systems

The Vertex Systems company website: a marketing site for a small business-systems/automation/software-development agency, with a working CRM behind it and an automated prospect finder that delivers scored leads into that CRM.

```
/                     marketing site (hero, what we build, selected work,
                      system demonstrations, how we work, about, contact)
/work/zelvaria        flagship case study
/team, /team/<slug>   team profiles
/systems/crm/*        CRM — Dashboard, Leads, Customers, Appointments,
                      Tasks, Notes, Activity, Reports (login required once
                      Supabase is connected, open in demo mode before that)
/systems/booking      Booking Platform — preview page
/systems/operations   Operations Platform — preview page
/systems/automation   Automation System — preview page
```

**Stack:** React + TypeScript + Vite + Tailwind (frontend, hosted on GitHub Pages) · Supabase (Postgres, Auth, Realtime: the CRM backend) · GitHub Actions (scheduled prospect finder) · Google Places API (lead discovery).

## How it fits together

```
Google Places API ─┐
                   ├─▶ Prospect finder (GitHub Actions, weekly)
prospects' own     │        │  discover → inspect → score
public websites ───┘        ▼
                     Supabase (Postgres, Row Level Security)
                            ▲  ▲
        signed-in team      │  │ service-role key (Actions secret only)
   React CRM (/systems/crm) ─┘
```

- The team signs in to the CRM (Supabase Auth) and works the **Leads** page: score, per-criterion evidence, a draft opening line, and status / next-action / outcome tracking.
- The finder only **delivers leads**. Outreach emails are written and sent by a human.

## 1. Run it as-is (no setup)

```bash
npm install
npm run dev
```

The CRM runs on local mock data (the "Demo data" badge in its top bar confirms this). No login required in this mode.

## 2. Connect Supabase (makes the CRM real)

1. **Create a project** at [supabase.com](https://supabase.com).
2. **Create the tables:** SQL Editor → New query → paste `supabase/migrations/0001_crm.sql` → Run. This also turns on Row Level Security (signed-in users only) and Realtime.
3. **Lock down sign-ups (important):** Authentication → Providers → Email → turn **off** "Allow new users to sign up". The anon key is visible in the website bundle, so this is what keeps strangers out.
4. **Create the team logins:** Authentication → Users → Add user (email + password) for each teammate.
5. **Local dev:** copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Project Settings → API). Restart `npm run dev`; the top bar now says "Live" and asks you to sign in.
6. **Live site:** GitHub repo → Settings → Secrets and variables → Actions → **Variables** tab → add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then push (or re-run the "Deploy to GitHub Pages" workflow). Without these the deployed site shows demo data.
7. *(Optional)* load the fake demo rows: `SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run seed`.

Never put the `service_role` key in a `VITE_` variable or commit it: it bypasses Row Level Security.

## 3. The prospect finder

Implements the "Initial Target Clients & Prospecting Guide (Philippines)": it searches Google Maps listings for the guide's niches (dental, aesthetic/dermatology, hair-transplant/beauty, construction, professional services, real estate) in Metro Manila, Cebu and Davao, inspects each business's own website for the gaps the guide lists (no online booking, no inquiry form, weak site, multiple branches...), scores it out of 15, and saves everything scoring 8+ as a **New** lead.

### One-time setup

1. **Google Places API key:** in [Google Cloud Console](https://console.cloud.google.com) create a project, enable **Places API (New)**, enable billing (Google requires a billing account; check the current free monthly allowance), and create an API key. Restrict the key to the Places API (New).
2. **GitHub secrets** (Settings → Secrets and variables → Actions → **Secrets**): `GOOGLE_PLACES_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.

### Running it

- **Automatically:** every Monday 09:00 Philippine time (`.github/workflows/find-leads.yml`). Each run works through a rotating slice of the niche × city grid to keep cost flat.
- **On demand:** Actions tab → "Find leads" → Run workflow (optionally a dry run, or a single niche/city).
- **Locally, without saving anything:**
  ```bash
  GOOGLE_PLACES_API_KEY=... npm run find-leads -- --dry-run --niche=dental --city=Makati
  ```
  (PowerShell: `$env:GOOGLE_PLACES_API_KEY="..."; npm run find-leads -- --dry-run --niche=dental --city=Makati`)
- **Check the scoring rubric:** `npm run find-leads:check`.

Change niches, cities, the minimum score and thresholds in `scripts/prospect-finder/config.ts`.

### Things to know

- **Scores are triage, not verdicts.** Every lead shows *why* it scored what it did. Open the site yourself before writing to anyone.
- **Unknown is not absent.** Sites the scanner can't read (blocked by robots.txt, unreachable, or built as a JavaScript app with an empty HTML shell) get no "no booking / no form" points, and the lead notes that it needs a manual look.
- **Public repo:** GitHub Actions logs are world-readable, so in CI the finder logs counts only, never business names or emails. Leads only ever go to Supabase.
- **Only publicly listed business details** are collected (Google listing + the business's own site). Keep outreach relevant and include an easy opt-out.
- GitHub pauses scheduled workflows after 60 days without repo activity; re-enable under the Actions tab if that happens.

## Project layout

```
src/
  data/
    marketing.ts     static content for the marketing site (services, work, demos, process, team)
    *.ts             CRM mock data + shared TypeScript types (the demo-mode fallback)
  lib/
    supabase.ts            Supabase client (null when not configured)
    AuthContext.tsx         sign-in state, gated off when unconfigured
    crmCollections.ts       live Supabase hooks + mock-data fallback, per collection
    assetPath.ts            prefix for files under public/
  components/
    marketing/       marketing site nav/footer/layout + one component per homepage section
    ui.tsx            shared Card/Badge/StatCard primitives (marketing site + CRM)
    Sidebar.tsx, Layout.tsx, Topbar.tsx, ProtectedRoute.tsx   CRM app shell
  pages/
    marketing/, team/, systems/   marketing pages, team profiles, system-demo previews
    Dashboard.tsx, Leads.tsx, ...   CRM pages (mounted under /systems/crm), plus Login.tsx
supabase/
  migrations/0001_crm.sql   tables, Row Level Security, Realtime
scripts/
  prospect-finder/   config.ts · places.ts (discover) · inspect.ts · score.ts · index.ts · score.check.ts
  seed.ts            optional: pushes the mock data into Supabase
.github/workflows/
  deploy.yml         build + publish to GitHub Pages
  find-leads.yml     scheduled prospect finder
```

`functions/`, `firebase.json`, `.firebaserc` and `firestore.*` are leftovers from an earlier Firebase plan. The site no longer uses them.
