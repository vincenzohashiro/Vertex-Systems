# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Brand

Tagline: "We build the systems behind modern businesses." Core message: businesses don't just need more software, they need systems that work together. Position Vertex as a software engineering and business automation company, not a web agency. Don't state a team size: the company scales along with its clients. Calls to action are "Discuss your project" and "Explore our solutions". Shared wording, services and industries live in `src/data/marketing.ts`; industries are markets served, not a claim about past clients.

## What this repo is

The Vertex Systems company website: a marketing site (`/`) for a software engineering and business automation company, with a working CRM demo (`/systems/crm/*`) and three lightweight system-demo preview pages (`/systems/booking`, `/systems/operations`, `/systems/automation`) built in. Single Vite/React SPA on the frontend, hosted statically on GitHub Pages (custom domain `vertex-systems.online`, see `public/CNAME`). The CRM's backend is **Supabase** (Postgres + Auth + Realtime); the marketing site and preview pages are fully static. A scheduled GitHub Actions job (the **prospect finder**) discovers and scores outreach leads and writes them into the CRM's Leads table. Emails to prospects are sent manually by a human — the system only delivers leads.

There is no test runner. The prospect finder's scoring rubric has a fixture-based check: `npm run find-leads:check`.

## Commands

Run from the repo root unless noted.

```bash
npm install              # frontend deps
npm run dev               # Vite dev server
npm run build              # tsc -b && vite build — always run this (not just tsc) before calling a change done
npm run lint                # oxlint
npm run seed                  # OPTIONAL: push the fake mock data into Supabase (needs SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
npm run find-leads -- --dry-run   # prospect finder: score leads, write nothing (needs GOOGLE_PLACES_API_KEY)
npm run find-leads:check        # fixture check of the scoring rubric + robots.txt parser
```

`npx tsc -b` type-checks the frontend (`tsconfig.app.json`) plus `vite.config.ts` and `scripts/prospect-finder/` (`tsconfig.node.json`). `scripts/seed.ts` is not type-checked (it imports `src/data/*`, which use extensionless imports that the Node config rejects).

**Deprecated Firebase leftovers:** `functions/` (its own npm project), `firebase.json`, `.firebaserc`, `firestore.*`, and the `emulators` script are from the earlier Firebase plan. The frontend no longer uses Firebase. Leave them alone until the user confirms they can be deleted.

`npm run lint` (oxlint) currently fails to load its native Windows binding on this machine even on a clean checkout. That is an environment problem, not a code problem.

## Architecture

### Routing (`src/App.tsx`)

Single `HashRouter` (`.../#/...`) with three route groups:
- `<MarketingLayout>` wraps `/` (a single scrolling page, `src/pages/marketing/Home.tsx`), `/work/zelvaria` (flagship case study), `/team` + `/team/<slug>` (profiles), and the three `/systems/{booking,operations,automation}` preview pages (each now a fully custom page, not just the `SystemStubPage` template).
- `/systems/crm/login` → `Login`, unauthenticated.
- `<ProtectedRoute><Layout>` wraps everything under `/systems/crm/*` (Dashboard, Leads, Customers, Appointments, Tasks, Notes, Activity, Reports).
- A catch-all redirects unmatched paths to `/`.

**Because it's a `HashRouter`, plain `<a href="#id">` in-page anchors don't work** — the browser rewrites the fragment and the router reinterprets it as a route change. Section-scrolling on the marketing site is done via `element.scrollIntoView()` in click handlers (same page) or `navigate('/', { state: { scrollTo: id } })` read back by an effect in `Home.tsx` (cross-page). Follow this pattern for any new same-page navigation; don't reach for `href="#..."`.

### CRM data layer: Supabase-optional by design

`src/lib/crmCollections.ts` exports one hook per collection (`useLeads`, `useCustomers`, `useAppointments`, `useTasks`, `useNotes`, `useActivity`). Each returns `{ data, loading, error, refresh, add, update, remove }`. In the real CRM (`/systems/crm`) they read and write Supabase and **never show sample data**: a failed load is an error, not a fallback. In the public demo (`/demo/crm`), or when `VITE_SUPABASE_*` is unset, they use an in-memory copy of `src/data/*.ts` that resets on reload. Both modes share the same pages, so test changes in both. Writes throw a readable message on failure; RLS hides forbidden rows instead of erroring, so zero affected rows counts as a failure.

App types are camelCase, table columns snake_case; `crmCollections.ts` maps them shallowly (`with` <-> `with_name`, Postgres nulls become absent fields). jsonb columns (`score_breakdown`, `signals`) keep their own camelCase keys untouched. Add a column by editing `supabase/migrations/` (add a new numbered file; the user runs it in the Supabase SQL editor) **and** the type in `src/data/types.ts`.

`supabase.ts` sets `detectSessionInUrl: false` because the app uses `HashRouter` and a `#access_token=` fragment would be misread as a route. Sign-in is email + password only.

### CRM backend security model (Supabase)

The site is public and the anon key ships in the JS bundle, so **Row Level Security is on for every table**. Anyone can register, but a new account is a `pending` row in `team_members` with no access until an admin approves it. The first admin is set by hand in the SQL Editor (see README). Employees can read, add and edit; only admins delete leads/customers or manage accounts. Those rules live in `supabase/migrations/0003_employee_access.sql`; hiding a button is never the protection. The activity log is written by database triggers, not the app. The `service_role` key bypasses RLS: it lives only in GitHub Actions secrets / a local shell, and must **never** be put in a `VITE_` variable or committed. The repo is public: never commit lead data or secrets.

Sign-in hardening (browser side, `src/lib/`): passwords are checked by `password.ts` (10+ characters; Supabase must be set to the same minimum, since the browser check can be skipped). Reset links use the PKCE flow (`supabase.ts`): the link returns `?code=` before the `#/` route, so it can't clash with HashRouter, and it only works in the browser that requested it. `ChangePassword.tsx` asks for the current password unless a reset link signed the tab in, and signs out other devices afterwards. `useIdleSignOut.ts` signs out after 30 idle minutes, shared across tabs via localStorage. "Keep me signed in" (`sessionStore.ts`, Supabase's `auth.storage`): off keeps the session in sessionStorage, handed to new tabs and kept in step over a BroadcastChannel; on keeps it in localStorage for 30 days and skips the idle limit. The PKCE code verifier always stays in localStorage so a reset link works in a new tab. Optional two-step verification (0008_two_step.sql): `crm_session_ok()` is true for an aal2 session or an account with no verified factor, and `is_approved_member` / `is_crm_admin` require it when asked about the caller, so every table rule follows. In the browser, `AuthContext` exposes `mfa` ('verify' only when the account has a verified factor and the session is aal1), `mfaEnrolled`, `startMfaSetup`, `verifyMfa`, `disableMfa`; `TwoStepGate.tsx` has the sign-in code screen and the Team page settings card. Enrolment is read from `session.user.factors`, not the assurance level's nextLevel, which stays aal2 for the rest of a verified session. Changing a password checks the current one with a throwaway client (`passwordIsCorrect`) so the session stays aal2. `NotFramed.tsx` stops the CRM running in a frame, and `vite.config.ts` adds a Content Security Policy meta tag to production builds: add any new outside service to it or the browser will block it. GitHub Pages can't send security headers, which is why these live in the page.

Code splitting: the CRM pages and Layout are `lazy()` in `App.tsx`, so website visitors never download them; sign-in pages stay in the main bundle. See REDESIGN.md for the website/back-office boundary.

Mobile layout: below `lg` the CRM shows `MobileTabBar.tsx` (Home, Leads, add lead, Customers, More = the sidebar drawer); Leads switches to cards below `md` (`useMediaQuery`); edit dialogs are bottom sheets below `sm`; inputs are 16px on phones so iOS doesn't zoom.

Customer currency (`customers.currency`, 0006): PHP, USD or EUR; `src/lib/format.ts` has `useMoney(value, currency)` and `useMoneyTotal`, which converts totals into pesos with `src/lib/exchangeRates.ts` (ECB rates from api.frankfurter.dev, in the CSP, cached 12 hours in localStorage) and falls back to per-currency totals when rates are unavailable. The sidebar's `ClockWidget.tsx` uses `useMyTimer` (`src/lib/timeEntries.ts`) and the same `clock_in` / `clock_out` RPCs as the Time page; in the demo it runs on local state only.

Duplicate leads (`0007_lead_duplicates.sql`): a before-insert trigger refuses a lead typed in by a signed-in user when an existing lead matches on normalized email, phone (last 10 digits), website (host, or host + page for Facebook-style sites) or name + city. `src/lib/duplicates.ts` mirrors the same normalizers for the live warning on the form; change both together.

Commission credit (`0006_lead_research.sql`): `leads.added_by` / `added_by_name` are set by the `leads_stamp_added_by` trigger to `auth.uid()` on insert, whatever the browser sends; on update only `is_crm_admin` may change `added_by`, and the name always follows the person's current Team name (`team_members_rename_added_by`). The app shows it on Add Lead, the Leads table and filter, the Edit dialog (admin select) and Reports.

### Prospect finder (`scripts/prospect-finder/`, `.github/workflows/find-leads.yml`)

Weekly GitHub Actions job (also `workflow_dispatch`) implementing the "Vertex Systems Initial Target Clients & Prospecting Guide (Philippines)". Pipeline: **discover** (Google Places API (New) text search over niche x city, `places.ts`) -> **inspect** (polite fetch of each business's own website + one contact page, honoring robots.txt, `inspect.ts`) -> **score** (pure function implementing the guide's 15-point rubric, `score.ts`) -> **deliver** (upsert into the `leads` table with `source='Prospect Finder'`, `status='New'`, deduped on `place_id`, `index.ts`). Niches, cities, thresholds and the minimum score are all in `config.ts`.

Rules to keep:
- **Official APIs only** for discovery. Do not scrape Google Maps or the directory sites (ToS).
- **Unknown is not absent.** A site that is blocked, unreachable, or a JavaScript app shell (`clientRendered`) earns no "no booking / no form" points; the lead says why. Don't loosen this — false leads waste the team's time.
- **Never log lead details in CI.** Actions logs on a public repo are world-readable, so with `CI=true` the script prints counts only.
- Leads are only ever *delivered*; outreach emails are sent by a human. The auto-drafted `outreach_angle` is a starting point they edit.
- Scores are triage, not a claim that the business needs Vertex. Only publicly listed business contact details are collected.

The Leads page (`src/pages/Leads.tsx`) shows the score, the per-criterion evidence, the draft opening line, and lets the team track status / contacted date / next action / outcome.

### Shared UI (`src/components/ui.tsx`)

`Card`, `Badge` (color keyed by the exact string passed as children — add new statuses to the `badgeColors` map), `StatCard`, and the `accentClasses`/`Accent` palette (`indigo`/`emerald`/`amber`/`rose`) are shared by both the marketing site and the CRM. There is no manual dark-mode toggle anywhere — theming is Tailwind's default `dark:` / `prefers-color-scheme` strategy throughout; don't introduce a toggle or a second design system for new marketing sections.

### Marketing site content (`src/data/marketing.ts`)

Homepage/preview-page copy (services, placeholder case studies, the 4 system-demo cards, process steps, team blurb) lives in one typed data file, mirroring the CRM's `src/data/*.ts` mock-data pattern — edit content there rather than inline in components. `src/components/marketing/SystemStubPage.tsx` is a generic template (title/tagline/icon/accent/features props) driving all three `/systems/{booking,operations,automation}` pages; add a new preview page by supplying content to that template, not by writing a new page from scratch.

### Deployment & assets

Pushing to `main` runs `.github/workflows/deploy.yml`: `npm ci && npm run build`, then publishes `dist/` to GitHub Pages at `vertex-systems.online`. The CRM's `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are baked in at build time from **repository variables** (public by design); if unset, the live site silently falls back to demo data. The prospect finder's secrets (`GOOGLE_PLACES_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) are repository **secrets**.

Reference anything under `public/` (e.g. `/projects/*.png`) through `assetPath()` from `src/lib/assetPath.ts`, which prefixes `import.meta.env.BASE_URL` — bare `/projects/x.png` paths broke previously under a Pages subpath.

### Client work data rule

`clientWork` in `src/data/marketing.ts` lists only verified details (what the site is, what it does, a live link). Don't invent tech stacks, roles or results for a project. `archivedClientWork` holds entries hidden from the site.
