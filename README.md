# Vertex Systems

The Vertex Systems company website: a marketing site for a software engineering and business automation company, with a working CRM behind it and an automated prospect finder that delivers scored leads into that CRM.

```
/                     marketing site (hero, what we build, selected work,
                      system demonstrations, how we work, about, contact)
/work/zelvaria        flagship case study
/team, /team/<slug>   team profiles
/systems/crm/*        the team's CRM (login required)
/demo/crm/*           public CRM demo: sample data, nothing is saved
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

1. **Create a project** at [supabase.com](https://supabase.com), or restore the existing one if it was paused.
2. **Create the tables:** SQL Editor → New query, then paste and run these files one at a time, in order:
   `supabase/migrations/0001_crm.sql`, `0002_team_approval.sql`, `0003_employee_access.sql`, `0004_time_tracker.sql`, `0005_website_inquiries.sql`, `0006_lead_research.sql`, `0007_lead_duplicates.sql`, `0008_two_step.sql`, `0009_lead_outreach.sql`, `0010_vertex_cloud.sql`, `0011_billing.sql`, `0012_finance.sql`. All are safe to re-run.
3. **Allow registration:** Authentication → Sign In / Providers → Email. Keep "Allow new users to sign up" **on**, and set **Minimum password length to 10** to match the sign-up form. New accounts see nothing until an admin approves them. Leave "Confirm email" off until step 6 is done.
4. **Allow the reset links:** Authentication → URL Configuration. Set **Site URL** to `https://vertex-systems.online` and add these **Redirect URLs**: `https://vertex-systems.online/**` and `http://localhost:5173/**`. Supabase won't send people back to any other address.
5. **Connect the site:** GitHub repo → Settings → Secrets and variables → Actions → **Variables** → set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Supabase → Project Settings → API), then re-run the "Deploy to GitHub Pages" workflow. For local dev, put the same two values in `.env.local` and restart `npm run dev`.
6. **Send email through your own SMTP:** Authentication → Emails → SMTP Settings. Without this, Supabase's built-in mailer only delivers to members of your Supabase organization and only a few emails an hour, so password reset emails won't reach employees. Any SMTP provider works (Resend, Brevo, Mailgun, or a Google Workspace account). Once a test reset email arrives, turn **Confirm email** on in step 3, so nobody can register with an address they don't own.
7. **Make yourself admin:** register at `/#/systems/crm/register`, then run this once in the SQL Editor with your own email:
   ```sql
   update public.team_members set status = 'approved', role = 'admin', approved_at = now()
   where email = 'you@example.com';
   ```
   Press "Check again" on the waiting screen.

Don't run `npm run seed` on the real CRM: it loads made-up customers.

### Adding and removing employees

1. The employee registers at `/#/systems/crm/register` and tells you they did.
2. An admin opens **Team** and presses **Approve**. Only approve people you were expecting: anyone can fill in that form.
3. When someone leaves, press **Suspend access**. It takes effect immediately.

| | Employee | Admin |
|---|---|---|
| See, add and edit leads, customers, appointments, tasks, notes | yes | yes |
| Delete appointments, tasks, notes | yes | yes |
| Delete leads and customers | no | yes |
| Change who a lead is credited to ("Added by") | no | yes |
| Clock in and out, see own hours | yes | yes |
| See, add, correct and delete everyone's hours | no | yes |
| Approve, promote and suspend people | no | yes |

**Clocking in:** the box at the top of the CRM sidebar clocks you in and out, shows how long the current shift has run and your total for today, and links to your hours on the Time page.

**Currencies:** each customer is billed in pesos, US dollars or euros (set in the customer's Edit dialog; existing customers stay in pesos). Totals such as monthly recurring revenue are converted into pesos at the day's European Central Bank rates (from frankfurter.dev, refreshed every 12 hours), with the original amounts shown underneath; dollar and euro customers also show their peso value. If the rates can't be loaded, totals are shown per currency instead, for example "₱45,000 + €1,200".

**Email outreach:** open a lead, send the email from your own mailbox, then press **Mark as emailed**. The lead moves from New to Contacted and records who sent it. **Follow-ups due** lists leads with no reply, grouped by how long ago the last email went out (5 days, 12 days, 2 weeks, 1 month; the numbers are `FOLLOW_UP_STAGES` in `src/lib/outreach.ts`). **Mark follow-up sent** restarts the clock, **They replied** takes a lead out of the queue, and the last email can be undone by whoever marked it or an admin. The Outreach column shows who emailed a lead and, as initials, who on the team has already opened it (`0009_lead_outreach.sql`).

**Billing:** on the Customers page, **Billing** on a customer opens their invoices. Add an invoice each time you bill them (it starts at their monthly fee, due in 15 days), then **Record payment** whenever money arrives, including part payments. Payments can never add up to more than the invoice. The dashboard's **Collected This Month** is the money actually received this month, with what is still owed and overdue underneath. Only an admin can delete an invoice; a payment can be removed by whoever recorded it or an admin (`0011_billing.sql`).

**Importing invoice PDFs:** on the Customers page, **Import invoices** (or drop PDFs on the page) reads the invoice number, dates, currency, total, line items and Bill To from each PDF, in the browser: nothing is uploaded. It matches the customer by email, then name, or offers to add them. One PDF opens a check before saving; several open a table, one row each, with anything that needs a fix (duplicate number, no customer, unreadable file) marked. Tick **Paid** on any that were already paid. An invoice number can only be used once, so the same PDF can't be imported twice (`src/lib/invoicePdf.ts`).

**Finance (admins only):** money in (customer payments from Billing plus other income such as an opening balance or owner top-up), money out (expenses you add here), net profit and the all-time balance, for this month, last month, this year or all time, with a 12-month chart, expenses by category, what customers still owe, and a CSV export. Other currencies are converted at today's rates. Employees don't see the menu item, the page refuses them, and the database returns nothing to them (`0012_finance.sql`). The dashboard's money card is shown to admins only.

**Vertex Cloud employees:** admins see who has used their employee key, on which PC, when they were last seen and how much AI they used today on the Team page. Press **Connect Garden** and paste the line into Garden, under Settings, Vertex Cloud employees. Garden can only send this list; it can't read the CRM. Keys are made and removed in Garden, not here.

**Duplicate leads:** Add Lead refuses a business that is already a lead: same email, same contact number, same website, or the same business name in the same place. A similar name only shows a warning. The database enforces the same rule (`0007_lead_duplicates.sql`), so a lead can't be re-added to claim it for commission. Website inquiries and the prospect finder are not blocked.

**Commission tracking:** every lead added by hand records who added it (the signed-in person), shown as **Added by** on the Leads page and totalled per person in **Reports → Leads Added per Person**. The database sets it, so nobody can add a lead in someone else's name; only an admin can correct it, in the lead's Edit dialog. Leads from the website form or the prospect finder have nobody. Leads added before `0006_lead_research.sql` was run also have nobody; an admin can credit them by hand.

Anyone can change their own name on the Team page, and their password with the key button at the top of the CRM (it asks for the current one). A forgotten password is reset with **Forgot password?** on the sign-in page; the link works once, for an hour, in the browser that asked for it. Until SMTP is set up (step 6), an admin can instead delete the user in Supabase (Authentication → Users) and have them register again. Their leads and tasks are kept.

### Security

- **Access rules live in the database** (Row Level Security, migrations 0002 to 0005), not in the page. Signed-out visitors can read nothing and can only call `submit_inquiry`.
- **Two-step verification (optional, per person):** anyone can turn it on for their own account on the Team page ("Two-step verification" under Your account) with an authenticator app. Once on, the database refuses that account's data to any session that hasn't entered the code (migration 0008), so a stolen password alone opens nothing. Accounts without it work as before. Admins see who has it on and can **Reset two-step** for someone who lost their phone (it also signs them out everywhere). If the only admin loses theirs, run in the SQL Editor: `delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'you@example.com');`
- **Passwords:** at least 10 characters, no common passwords, no name or email inside. Changing a password signs out every other device.
- **Idle sign-out:** after 30 minutes without activity in any CRM tab, the browser is signed out. The CRM also refuses to run inside another site's frame.
- **Keep me signed in:** off by default. Off, the sign-in lasts until the browser closes (sessionStorage, shared between open tabs) and the idle sign-out applies. On, it lasts 30 days on that device (localStorage) with no idle sign-out. Supabase keeps the session in browser storage, not in a cookie.
- **Content Security Policy:** the published page only loads code from this site, and only talks to Supabase (see `vite.config.ts`). Add a domain there before using a new outside service, or it will be blocked.
- **What only the Supabase dashboard can do:** steps 3, 4 and 6 above. Supabase Pro adds leaked-password checks (Authentication → Attack Protection).
- Approve only people you expect, and suspend people the day they leave.

### Keeping the database awake

Supabase pauses free projects after about a week without activity. `.github/workflows/keep-db-awake.yml` reads from the database twice a day to prevent that, and fails (GitHub emails you) if the database is unreachable or its tables are missing. This lowers the risk but isn't a guarantee: only a paid Supabase plan is never paused. Free projects also have no automatic backups.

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
    Dashboard.tsx, Leads.tsx, ...   CRM pages (mounted under /systems/crm), loaded only when the CRM is opened; plus Login.tsx
supabase/
  migrations/0001_crm.sql               tables, Row Level Security, Realtime
  migrations/0002_team_approval.sql     accounts need approval
  migrations/0003_employee_access.sql   admin/employee roles, activity log, lead -> customer
  migrations/0004_time_tracker.sql      employee hours
  migrations/0005_website_inquiries.sql inquiry form -> new lead
  migrations/0006_lead_research.sql     research fields, who added each lead, customer currency
  migrations/0007_lead_duplicates.sql   refuses duplicate leads
  migrations/0008_two_step.sql          optional two-step verification, enforced per account
  migrations/0010_vertex_cloud.sql      Vertex Cloud employee status, sent by Garden, admins only
  migrations/0011_billing.sql           Invoices and payments; the dashboard counts money collected
  migrations/0012_finance.sql           Expenses and other income for the admin-only Finance page
scripts/
  prospect-finder/   config.ts · places.ts (discover) · inspect.ts · score.ts · index.ts · score.check.ts
  seed.ts            optional: pushes the mock data into Supabase
.github/workflows/
  deploy.yml         build + publish to GitHub Pages
  find-leads.yml     scheduled prospect finder
```

`functions/`, `firebase.json`, `.firebaserc` and `firestore.*` are leftovers from an earlier Firebase plan. The site no longer uses them.
