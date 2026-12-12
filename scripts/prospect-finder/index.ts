// Prospect finder: Discover -> Inspect -> Diagnose -> Score -> Research contact
// -> Personalize -> (deliver to the CRM as "Track"), per the Vertex Systems
// prospecting guide. Emails to prospects are sent by a human; this only puts
// scored leads into the CRM's Leads page.
//
//   npx tsx scripts/prospect-finder/index.ts --dry-run
//   npx tsx scripts/prospect-finder/index.ts --dry-run --niche=dental --city=Makati
//   npx tsx scripts/prospect-finder/index.ts            # writes to Supabase
//
// Flags:  --dry-run  print scored leads, write nothing
//         --all      search the whole niche x city grid (skip weekly rotation)
//         --niche=ID / --city=NAME   restrict the grid (also skips rotation)
//
// Env:    GOOGLE_PLACES_API_KEY                    (always)
//         SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY  (required unless --dry-run;
//                                                    if set on a dry run they're
//                                                    used to skip known leads)
//
// NOTE: on a public repo, GitHub Actions logs are world-readable, so when the
// CI env var is set this prints counts only, never business names or emails.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { cities, niches, settings, type NicheConfig } from './config.ts'
import { hostOf, inspectSite, isSocialOnly, type SiteAnalysis } from './inspect.ts'
import { searchPlaces, type Place } from './places.ts'
import { buildOutreachAngle, scoreProspect, type ScoreResult, type WebsiteKind } from './score.ts'

const args = process.argv.slice(2)
const flag = (name: string) => args.includes(`--${name}`)
const option = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)

const dryRun = flag('dry-run')
const quiet = Boolean(process.env.CI)
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const placesKey = process.env.GOOGLE_PLACES_API_KEY
if (!placesKey) fail('Set GOOGLE_PLACES_API_KEY (Google Cloud -> Places API (New) -> API key).')

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!dryRun && (!supabaseUrl || !supabaseKey)) {
  fail('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, or pass --dry-run.')
}
const supabase: SupabaseClient | null =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } }) : null

function fail(message: string): never {
  console.error(message)
  process.exit(1)
}

// ---- 1. Discover ------------------------------------------------------------

interface Combo {
  niche: NicheConfig
  query: string
  city: string
}

function chooseCombos(): Combo[] {
  const nicheFilter = option('niche')
  const cityFilter = option('city')?.toLowerCase()
  const all: Combo[] = []
  for (const niche of niches) {
    if (nicheFilter && niche.id !== nicheFilter) continue
    for (const query of niche.queries) {
      for (const city of cities) {
        if (cityFilter && city.toLowerCase() !== cityFilter) continue
        all.push({ niche, query, city })
      }
    }
  }
  if (all.length === 0) fail('No niche/city combination matches --niche / --city.')
  if (flag('all') || nicheFilter || cityFilter || all.length <= settings.queriesPerRun) return all

  // Weekly rotation: each run takes the next slice of the grid, so cost per
  // run stays flat and every combination is covered over a few weeks.
  const week = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000))
  const start = (week * settings.queriesPerRun) % all.length
  return Array.from({ length: settings.queriesPerRun }, (_, i) => all[(start + i) % all.length])
}

interface Candidate {
  place: Place
  niche: NicheConfig
  city: string
}

async function discover(combos: Combo[]): Promise<Map<string, Candidate>> {
  const found = new Map<string, Candidate>()
  let succeeded = 0
  for (const combo of combos) {
    try {
      const places = await searchPlaces(`${combo.query} in ${combo.city}, Philippines`, placesKey!, settings.maxPagesPerQuery)
      succeeded++
      for (const place of places) {
        if (!found.has(place.placeId)) found.set(place.placeId, { place, niche: combo.niche, city: combo.city })
      }
      if (!quiet) console.log(`Discovered ${places.length} for "${combo.query}" in ${combo.city}`)
    } catch (error) {
      console.error(error instanceof Error ? error.message : error)
    }
  }
  if (succeeded === 0) fail('Every Places API search failed, check the API key, billing and that Places API (New) is enabled.')
  return found
}

// ---- helpers ----------------------------------------------------------------

function websiteKindOf(url: string | null): WebsiteKind {
  if (!url) return 'none'
  return isSocialOnly(url) ? 'social' : 'site'
}

/** One business can have several Google listings (branches). Group by website host. */
interface Group {
  members: Candidate[]
  lead: Candidate
  branchCount: number
  reviewCount: number
  websiteKind: WebsiteKind
}

function groupBusinesses(candidates: Candidate[]): Group[] {
  const byKey = new Map<string, Candidate[]>()
  for (const c of candidates) {
    const kind = websiteKindOf(c.place.website)
    const key = kind === 'site' ? (hostOf(c.place.website!) ?? c.place.placeId) : c.place.placeId
    byKey.set(key, [...(byKey.get(key) ?? []), c])
  }
  return [...byKey.values()].map((members) => {
    const lead = members.reduce((best, m) => (m.place.reviewCount > best.place.reviewCount ? m : best))
    return {
      members,
      lead,
      branchCount: members.length,
      reviewCount: members.reduce((sum, m) => sum + m.place.reviewCount, 0),
      websiteKind: websiteKindOf(lead.place.website),
    }
  })
}

async function loadKnownLeads() {
  const placeIds = new Set<string>()
  const hosts = new Set<string>()
  if (!supabase) return { placeIds, hosts }
  const { data, error } = await supabase.from('leads').select('place_id, website').not('place_id', 'is', null).limit(10_000)
  if (error) fail(`Could not read existing leads: ${error.message}`)
  for (const row of data ?? []) {
    placeIds.add(row.place_id as string)
    const host = row.website ? hostOf(row.website as string) : null
    if (host) hosts.add(host)
  }
  return { placeIds, hosts }
}

// ---- main -------------------------------------------------------------------

interface Prospect {
  group: Group
  score: ScoreResult
  analysis: SiteAnalysis | null
  angle: string
  email: string
}

const combos = chooseCombos()
if (!quiet) console.log(`Searching ${combos.length} niche/city combination(s)${dryRun ? ' (dry run)' : ''}...`)

const discovered = await discover(combos)
const known = await loadKnownLeads()

const fresh = groupBusinesses([...discovered.values()])
  .filter((g) => !g.members.some((m) => known.placeIds.has(m.place.placeId)))
  .filter((g) => {
    const host = g.websiteKind === 'site' ? hostOf(g.lead.place.website!) : null
    return !host || !known.hosts.has(host)
  })
  .sort((a, b) => b.reviewCount - a.reviewCount)
  .slice(0, settings.maxInspectionsPerRun)

console.log(`${discovered.size} places found, ${fresh.length} new businesses to inspect.`)

const prospects: Prospect[] = []
const currentYear = new Date().getFullYear()

for (const [i, group] of fresh.entries()) {
  const { place, niche } = group.lead
  const analysis = group.websiteKind === 'site' ? await inspectSite(place.website!) : null

  const score = scoreProspect(
    {
      reviewCount: group.reviewCount,
      highValueNiche: niche.highValue,
      branchCount: group.branchCount,
      websiteKind: group.websiteKind,
      analysis,
    },
    settings,
    currentYear,
  )

  if (score.total >= settings.minScore) {
    prospects.push({
      group,
      score,
      analysis,
      angle: buildOutreachAngle(place.name, niche.plural, score.breakdown, group.websiteKind),
      email: analysis?.emails[0] ?? '',
    })
  }
  if (!quiet) console.log(`[${i + 1}/${fresh.length}] ${place.name}: ${score.total}/15${score.total >= settings.minScore ? '  <- lead' : ''}`)
  if (analysis) await sleep(settings.requestDelayMs)
}

prospects.sort((a, b) => b.score.total - a.score.total)
console.log(`${prospects.length} prospect(s) scored ${settings.minScore}+ out of ${fresh.length} inspected.`)

if (!quiet && prospects.length > 0) {
  console.table(
    prospects.map((p) => ({
      score: p.score.total,
      business: p.group.lead.place.name,
      niche: p.group.lead.niche.id,
      city: p.group.lead.city,
      website: p.group.lead.place.website ?? '(none)',
      email: p.email || '(none found)',
    })),
  )
}

if (dryRun || prospects.length === 0) {
  if (dryRun) console.log('Dry run: nothing written.')
  process.exit(0)
}

// ---- 2. Deliver to the CRM --------------------------------------------------

const rows = prospects.map(({ group, score, analysis, angle, email }) => {
  const { place, niche, city } = group.lead
  const otherEmails = analysis?.emails.slice(1) ?? []
  return {
    name: place.name,
    company: niche.singular,
    email,
    phone: place.phone ?? '',
    status: 'New',
    source: 'Prospect Finder',
    value: 0,
    owner: '',
    place_id: place.placeId,
    niche: niche.id,
    city,
    website: place.website,
    address: place.address,
    prospect_score: score.total,
    score_breakdown: score.breakdown,
    signals: otherEmails.length > 0 ? [...score.signals, `Other public email(s): ${otherEmails.join(', ')}`] : score.signals,
    outreach_angle: angle,
  }
})

let inserted = 0
for (let i = 0; i < rows.length; i += 50) {
  // ignoreDuplicates: a re-run never overwrites a lead a teammate already worked.
  const { data, error } = await supabase!
    .from('leads')
    .upsert(rows.slice(i, i + 50), { onConflict: 'place_id', ignoreDuplicates: true })
    .select('place_id')
  if (error) fail(`Could not save leads: ${error.message}`)
  inserted += data?.length ?? 0
}

if (inserted > 0) {
  const { error } = await supabase!.from('activity').insert({
    type: 'lead',
    message: `Prospect finder added ${inserted} new lead${inserted === 1 ? '' : 's'} (top score ${prospects[0].score.total}/15)`,
    actor: 'Prospect Finder',
  })
  if (error) console.error(`Leads saved, but the activity entry failed: ${error.message}`)
}

console.log(`Saved ${inserted} new lead(s) to the CRM.`)
