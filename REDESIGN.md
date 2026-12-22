# Website redesign: brief and boundary

This repo holds two products. The redesign covers only the first.

| | Website (front end) | CRM (back office) |
|---|---|---|
| Who uses it | Prospects and clients | The Vertex team |
| Routes | `/`, `/technologies`, `/operations`, `/marketing`, `/about`, `/contact` (`/inquiries` redirects there), `/work/*`, `/systems/booking`, `/systems/operations`, `/systems/automation`, `/systems/pos`, `/team`, `/team/*` | `/systems/crm/*` (real) and `/demo/crm/*` (public demo) |
| Code | `src/components/marketing/`, `src/pages/marketing/`, `src/pages/team/`, `src/pages/systems/`, `src/data/marketing.ts`, the `.site` block in `src/index.css` | Everything else under `src/components/`, `src/pages/`, `src/lib/`, plus `supabase/` |
| Styling | `.site` design tokens (`--color-paper`, `--color-ink`, `--color-vblue`…), Archivo font | Tailwind slate/blue, Inter and Manrope fonts |

The CRM already loads separately (`lazy()` in `src/App.tsx`), so the website can be rebuilt without touching it, and visitors never download it.

## What the redesign must keep working

1. **The inquiry form.** It calls the database function `submit_inquiry(contact_name, contact_email, inquiry, business, contact_phone, topic)` and becomes a High-priority lead in the CRM. Keep those fields (business, phone and topic may stay optional), and keep showing the function's own error messages: they are the rate limits ("We already have your inquiry…"). See `src/components/marketing/InquiryForm.tsx`.
2. **Links into the CRM.** The employee entry point (footer "Employees", `/systems/crm`), and the CRM demo link (`/demo/crm`) from the systems section.
3. **Page addresses.** The routes above use hash URLs (`/#/work/zelvaria`), because GitHub Pages can't route. Keep them, or set up redirects, so shared links don't break. `inquiryPath(topic)` builds `/inquiries?about=…` links that preselect the topic.
4. **Security policy.** `vite.config.ts` sets a Content Security Policy that only allows this site, Google Fonts, Supabase and the exchange-rate API. Any new outside service (analytics, video, maps, a new font host) has to be added there, or it will be blocked silently.
5. **Images and files** go in `public/` and are referenced with `assetPath()`, so they work on any host.
6. **The basics already in place:** light and dark themes (`theme.ts`), reduced-motion support, phones down to 360px wide, keyboard focus, and the CRM's refusal to run inside a frame (`NotFramed.tsx`, CRM only).

## What exists today

**Structure (Dec 2026): Build. Operate. Grow.** Six main pages: Home, Technologies, Operations, Marketing, About Us and Contact, with "Inquire Now" as the main button. Their wording lives in `src/data/divisions.ts`.

- **Home** (`src/pages/marketing/Home.tsx`): Hero (dark navy, division graph, ASCII backdrop, venom button) → Introduction → Three Divisions → Everything Your Business Needs. Connected. (needs table, then the customer journey as an exploded view) → Why Choose Vertex Systems? → Your Next Step Starts Here.
- **Division pages** (`DivisionPage.tsx`, one component for all three): hero, introduction, service categories, problems we solve, how it works, engagement options, FAQ, inquiry form. Technologies also shows the before/after comparison, client work, system demos and the power bank project.
- **About** adds mission, vision, philosophy, the team and the industries we work with. **Contact** holds the full inquiry form and contact details.
- The site starts in dark mode; the toggle still offers light. `.site` clips sideways overflow, so no page can scroll horizontally.

**Other pages:** two case studies (Zelvaria, AI Smart Power Bank), four system demo previews (booking, operations, automation, POS), team index and three profiles.

**Content** lives in `src/data/marketing.ts` (services, client work, system demos, process steps, industries, team, brand), separate from the components. A redesign can reuse it, or rewrite it alongside.

**Removed as preparation:** nine components that were no longer used anywhere (BeyondWebsites, FlagshipProject, StatBand, TechStack, CountUp, GradientBlob, SectionHeading, TiltCard, Reveal) and their unused animation styles.

## Decisions needed before design starts

- **Direction:** keep the current look (technical, blue on light grey, wide Archivo type) and refine it, or start fresh? Two or three reference sites you like help most.
- **Brand:** is the V logo and blue (#085AF2) staying? Any new brand assets coming?
- **Structure:** which home sections stay, merge or go? Do the four system demo pages and the team profiles stay?
- **Content:** same text, or a copy rewrite at the same time?
- **Scope of motion:** the current site uses restrained entrances. More, less, or the same?

## Suggested way to work

1. Build on a branch and preview it before replacing the live site.
2. Set the new design tokens inside the `.site` block first, then rebuild one section at a time, keeping `data/marketing.ts` as the content source.
3. Check each page at phone and desktop widths, in both themes, and check that the browser console shows no security-policy errors.
4. Leave the CRM routes, `src/lib/`, and `supabase/` untouched. If the website needs something from them, it goes through the existing pieces (`supabase.rpc('submit_inquiry')`, `useAuth()` for the "Dashboard" link).
