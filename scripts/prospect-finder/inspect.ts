// "Inspect" + "Research contact" steps of the guide's workflow: fetch a
// prospect's public website (homepage plus one contact page) and record what
// is *observable* about the customer journey. Deliberately dependency-free
// (regex over HTML): these are coarse heuristics for triage, never a verdict.
import { settings } from './config.ts'

export interface SiteAnalysis {
  /** 'blocked' = robots.txt disallows us, so nothing was judged. */
  status: 'ok' | 'unreachable' | 'blocked'
  error?: string
  https: boolean
  viewport: boolean
  copyrightYear: number | null
  textLength: number
  /** What matched, e.g. "Calendly link"; null when no booking signal was found. */
  bookingSignal: string | null
  inquiryForm: boolean
  chatLinks: boolean
  emails: string[]
  serviceLinkCount: number
  branchKeyword: boolean
  /**
   * The page is a JavaScript app shell (React/Vue/etc.): the raw HTML has almost
   * no content, so booking / form / service / branch checks can't be trusted and
   * are treated as "unknown" rather than "absent".
   */
  clientRendered: boolean
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const SOCIAL_HOSTS = /(^|\.)(facebook|instagram|tiktok|linktr|linktree|twitter|x|youtube|shopee|lazada)\.(com|ee|ph)$/i

export function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./i, '').toLowerCase()
  } catch {
    return null
  }
}

/** A Facebook page listed as "website" is not a real website. */
export function isSocialOnly(url: string): boolean {
  const host = hostOf(url)
  return host !== null && SOCIAL_HOSTS.test(host)
}

// ---- robots.txt -------------------------------------------------------------

export function robotsAllows(robotsTxt: string, path: string, userAgent: string): boolean {
  const token = userAgent.split('/')[0].toLowerCase()
  const groups: { agents: string[]; rules: { allow: boolean; pattern: string }[] }[] = []
  let current: (typeof groups)[number] | null = null
  let lastWasAgent = false

  for (const raw of robotsTxt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim()
    const colon = line.indexOf(':')
    if (colon < 0) continue
    const field = line.slice(0, colon).trim().toLowerCase()
    const value = line.slice(colon + 1).trim()

    if (field === 'user-agent') {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] }
        groups.push(current)
      }
      current.agents.push(value.toLowerCase())
      lastWasAgent = true
    } else if ((field === 'allow' || field === 'disallow') && current) {
      current.rules.push({ allow: field === 'allow', pattern: value })
      lastWasAgent = false
    } else {
      lastWasAgent = false
    }
  }

  const group =
    groups.find((g) => g.agents.some((a) => a !== '*' && token.includes(a))) ?? groups.find((g) => g.agents.includes('*'))
  if (!group) return true

  // Longest matching pattern wins; Allow beats Disallow on a tie.
  let best: { allow: boolean; length: number } | null = null
  for (const rule of group.rules) {
    if (rule.pattern === '') continue
    const regex = new RegExp(
      '^' +
        rule.pattern
          .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
          .replace(/\*/g, '.*')
          .replace(/\\\$$/, '$'),
    )
    if (regex.test(path) && (!best || rule.pattern.length > best.length || (rule.pattern.length === best.length && rule.allow))) {
      best = { allow: rule.allow, length: rule.pattern.length }
    }
  }
  return best ? best.allow : true
}

// ---- fetching ---------------------------------------------------------------

async function fetchHtml(url: string): Promise<{ html: string; finalUrl: string }> {
  const res = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(settings.fetchTimeoutMs),
    headers: { 'User-Agent': settings.userAgent, Accept: 'text/html,application/xhtml+xml' },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const type = res.headers.get('content-type') ?? ''
  if (!/html|xml/i.test(type)) throw new Error(`not an HTML page (${type || 'unknown type'})`)
  return { html: (await res.text()).slice(0, 1_500_000), finalUrl: res.url || url }
}

async function fetchRobots(origin: string): Promise<string> {
  try {
    const res = await fetch(`${origin}/robots.txt`, {
      signal: AbortSignal.timeout(settings.fetchTimeoutMs),
      headers: { 'User-Agent': settings.userAgent },
    })
    return res.ok ? (await res.text()).slice(0, 200_000) : ''
  } catch {
    return ''
  }
}

// ---- HTML heuristics --------------------------------------------------------

const BOOKING_PATTERNS: [RegExp, string][] = [
  [/calendly\.com/i, 'Calendly link'],
  [/acuityscheduling\.com|squarespacescheduling\.com/i, 'Acuity scheduler'],
  [/setmore\.com|simplybook|booksy\.com|fresha\.com|zocdoc\.com|cal\.com|appointlet|square\.site\/appointments|squareup\.com\/appointments/i, 'booking-platform link'],
  [/\bbook\s*(an?\s*)?(appointment|consultation|now|online|a\s*visit|a\s*schedule)/i, '"Book ..." button/text'],
  [/\b(schedule|request)\s*(an?\s*)?(appointment|consultation)/i, '"Schedule/Request appointment" text'],
  [/online\s*(booking|appointment|scheduling)/i, '"Online booking" text'],
]

const FORM_EMBEDS = /typeform\.com|jotform\.com|forms\.gle|docs\.google\.com\/forms|hsforms\.|formspree\.io|wpcf7|wpforms|gravityforms|elementor-form|ninja-forms|fluentform/i

const ASSET_EXT = /\.(png|jpe?g|gif|svg|webp|avif|css|js|woff2?|ico|mp4)$/i
const JUNK_EMAIL_HOSTS = /(sentry|wixpress|example|domain|yourdomain|email|test)\./i

function findEmails(html: string, siteHost: string | null): string[] {
  const found = new Set<string>()
  for (const match of html.matchAll(/[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi)) {
    const email = match[0].toLowerCase().replace(/^u003e/, '')
    const domain = email.split('@')[1]
    if (ASSET_EXT.test(email) || JUNK_EMAIL_HOSTS.test(domain) || !/\.[a-z]{2,24}$/.test(domain)) continue
    found.add(email)
  }
  // Emails on the business's own domain are the most likely to be monitored.
  return [...found]
    .sort((a, b) => Number(b.endsWith(`@${siteHost}`)) - Number(a.endsWith(`@${siteHost}`)))
    .slice(0, 3)
}

function hasInquiryForm(html: string): boolean {
  if (FORM_EMBEDS.test(html)) return true
  for (const form of html.matchAll(/<form\b[\s\S]*?<\/form>/gi)) {
    const markup = form[0]
    if (/role=["']search["']|type=["']search["']|name=["'](s|q|search)["']/i.test(markup)) continue
    if (/<textarea/i.test(markup) || /type=["']email["']/i.test(markup) || /name=["'][^"']*(email|message|inquiry)/i.test(markup)) {
      return true
    }
  }
  return false
}

function bookingSignal(html: string): string | null {
  for (const [pattern, label] of BOOKING_PATTERNS) {
    if (pattern.test(html)) return label
  }
  return null
}

interface Anchor {
  href: string
  text: string
}

function anchorsOf(html: string, baseUrl: string): Anchor[] {
  const anchors: Anchor[] = []
  for (const match of html.matchAll(/<a\b[^>]*href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    try {
      const href = new URL(match[1], baseUrl).toString()
      const text = match[2].replace(/<[^>]*>/g, ' ').replace(/&nbsp;|\s+/g, ' ').trim()
      anchors.push({ href, text })
    } catch {
      // ignore unparsable hrefs (javascript:, malformed)
    }
  }
  return anchors
}

function copyrightYear(html: string): number | null {
  let latest: number | null = null
  for (const match of html.matchAll(/(?:©|&copy;|&#169;|copyright)[^0-9<]{0,30}(?:(?:19|20)\d{2}\s*[-–—]\s*)?((?:19|20)\d{2})/gi)) {
    const year = Number(match[1])
    if (latest === null || year > latest) latest = year
  }
  return latest
}

const visibleTextLength = (html: string) =>
  html
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim().length

// ---- main entry -------------------------------------------------------------

export async function inspectSite(websiteUrl: string): Promise<SiteAnalysis> {
  const empty: SiteAnalysis = {
    status: 'unreachable',
    https: false,
    viewport: false,
    copyrightYear: null,
    textLength: 0,
    bookingSignal: null,
    inquiryForm: false,
    chatLinks: false,
    emails: [],
    serviceLinkCount: 0,
    branchKeyword: false,
    clientRendered: false,
  }

  let origin: string
  try {
    origin = new URL(websiteUrl).origin
  } catch {
    return { ...empty, error: 'invalid website URL' }
  }

  const robots = await fetchRobots(origin)
  if (!robotsAllows(robots, '/', settings.userAgent)) return { ...empty, status: 'blocked' }

  let home: { html: string; finalUrl: string }
  try {
    home = await fetchHtml(websiteUrl)
  } catch (error) {
    return { ...empty, error: error instanceof Error ? error.message : String(error) }
  }

  const siteHost = hostOf(home.finalUrl)
  const anchors = anchorsOf(home.html, home.finalUrl)
  const sameSite = anchors.filter((a) => hostOf(a.href) === siteHost)

  const servicePaths = new Set<string>()
  let branchKeyword = false
  for (const a of sameSite) {
    const path = new URL(a.href).pathname
    if (path !== '/' && /service|treatment|procedure|practice|specialt|solution|dentistry|implant|whitening|orthodont|facial|laser|project/i.test(`${path} ${a.text}`)) {
      servicePaths.add(path.replace(/\/$/, ''))
    }
    if (a.text.length < 40 && /branches|locations|our clinics|find (a|us)|\bbranch\b/i.test(a.text)) branchKeyword = true
  }

  // One contact-ish page, if robots allows it: forms and emails often live there.
  let contactHtml = ''
  const contactLink = sameSite.find((a) => {
    const path = new URL(a.href).pathname
    return path !== '/' && /contact|inquir|appointment|book|reach|get-in-touch/i.test(`${path} ${a.text}`)
  })
  if (contactLink && robotsAllows(robots, new URL(contactLink.href).pathname, settings.userAgent)) {
    await sleep(settings.requestDelayMs)
    try {
      contactHtml = (await fetchHtml(contactLink.href)).html
    } catch {
      // The homepage alone is still enough to judge.
    }
  }

  const combined = `${home.html}\n${contactHtml}`
  const textLength = visibleTextLength(home.html)
  return {
    status: 'ok',
    https: home.finalUrl.startsWith('https://'),
    viewport: /<meta[^>]+name=["']viewport["']/i.test(home.html),
    copyrightYear: copyrightYear(home.html),
    textLength,
    clientRendered:
      textLength < 600 &&
      /<div[^>]+id=["'](root|app|__next|__nuxt|svelte)["']/i.test(home.html) &&
      /<script[^>]+src=/i.test(home.html),
    bookingSignal: bookingSignal(combined),
    inquiryForm: hasInquiryForm(combined),
    chatLinks: /m\.me\/|wa\.me\/|api\.whatsapp\.com|viber:\/\/|viber\.com/i.test(combined),
    emails: findEmails(combined, siteHost),
    serviceLinkCount: servicePaths.size,
    branchKeyword,
  }
}
