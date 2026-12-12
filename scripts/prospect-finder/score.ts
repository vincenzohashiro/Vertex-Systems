// "Diagnose" + "Score" + "Personalize" steps. Pure functions (no I/O) so the
// rubric can be checked with score.check.ts. Rubric = guide section 4, max 15.
import type { ScoreLine } from '../../src/data/types.ts'
import type { SiteAnalysis } from './inspect.ts'

export type WebsiteKind = 'none' | 'social' | 'site'

export interface ScoreInput {
  reviewCount: number
  highValueNiche: boolean
  branchCount: number
  websiteKind: WebsiteKind
  /** null when there was no real website to inspect. */
  analysis: SiteAnalysis | null
}

export interface ScoreThresholds {
  establishedReviews: number
  activeReviews: number
}

export interface ScoreResult {
  total: number
  breakdown: ScoreLine[]
  /** Human-readable observations shown on the lead. */
  signals: string[]
}

const STALE_AFTER_YEARS = 2

export function scoreProspect(input: ScoreInput, t: ScoreThresholds, currentYear: number): ScoreResult {
  const { analysis, websiteKind } = input
  const hasRealSite = websiteKind === 'site'
  const inspected = analysis?.status === 'ok'
  // Booking / form / service / branch checks need real page content; a
  // JavaScript app shell has none, so those lines stay "unknown" (no points).
  const judged = inspected && !analysis.clientRendered
  const signals: string[] = []

  const line = (key: string, label: string, max: number, earned: boolean, evidence: string): ScoreLine => ({
    key,
    label,
    points: earned ? max : 0,
    max,
    evidence,
  })

  // Weakness observations (guide: "Website has an obvious weakness").
  const weaknesses: string[] = []
  if (websiteKind === 'none') weaknesses.push('No website listed')
  if (websiteKind === 'social') weaknesses.push('Only a social-media page, no dedicated website')
  if (hasRealSite && analysis?.status === 'unreachable') weaknesses.push(`Website did not load (${analysis.error ?? 'no response'})`)
  if (inspected && !analysis.https) weaknesses.push('Site is not served over HTTPS')
  if (inspected && !analysis.viewport) weaknesses.push('No mobile viewport, likely not mobile-friendly')
  if (inspected && analysis.copyrightYear !== null && analysis.copyrightYear < currentYear - STALE_AFTER_YEARS) {
    weaknesses.push(`Site footer still says © ${analysis.copyrightYear}`)
  }

  const noBooking = websiteKind !== 'site' || (judged && analysis.bookingSignal === null)
  const manualContact = websiteKind !== 'site' || (judged && !analysis.inquiryForm)
  const branchEvidence =
    input.branchCount >= 2
      ? `${input.branchCount} listings share this business`
      : judged && analysis.branchKeyword
        ? 'Site links to branches/locations'
        : 'Single location found'

  const unknownSite = hasRealSite && !judged
  const unknownNote = !unknownSite
    ? ''
    : analysis?.status === 'blocked'
      ? 'Site not inspected (robots.txt disallows it)'
      : analysis?.status === 'ok'
        ? 'Site is built with JavaScript, so booking and forms could not be checked automatically. Review by hand'
        : 'Site could not be inspected'

  const breakdown: ScoreLine[] = [
    line('established', 'Established business', 1, input.reviewCount >= t.establishedReviews, `${input.reviewCount} Google reviews`),
    line(
      'professionalSite',
      'Professional website',
      1,
      inspected && analysis.https && analysis.viewport && (analysis.clientRendered || analysis.textLength > 500),
      inspected
        ? analysis.https && analysis.viewport && (analysis.clientRendered || analysis.textLength > 500)
          ? 'Loads over HTTPS and is mobile-ready'
          : 'Missing basics (HTTPS, mobile viewport or real content)'
        : hasRealSite
          ? unknownNote
          : 'No website to judge',
    ),
    line('weakness', 'Website has an obvious weakness', 2, weaknesses.length > 0, weaknesses.length > 0 ? weaknesses.join('; ') : 'None found'),
    line(
      'noBooking',
      'No online booking',
      2,
      noBooking,
      websiteKind !== 'site'
        ? 'No website, so no online booking'
        : !judged
          ? unknownNote
          : analysis.bookingSignal
            ? `Booking signal found: ${analysis.bookingSignal}`
            : 'No online booking found on the site',
    ),
    line(
      'manualContact',
      'Manual consultation / contact process',
      2,
      manualContact,
      websiteKind !== 'site'
        ? 'Customers can only call or message'
        : !judged
          ? unknownNote
          : analysis.inquiryForm
            ? 'Has an inquiry form'
            : analysis.chatLinks
              ? 'No inquiry form; contact is via chat apps / phone'
              : 'No inquiry form; contact is via phone / email only',
    ),
    line(
      'multipleServices',
      'Multiple services',
      1,
      judged && analysis.serviceLinkCount >= 4,
      judged ? `${analysis.serviceLinkCount} service-style pages linked` : 'Not assessed',
    ),
    line('multipleBranches', 'Multiple branches', 2, input.branchCount >= 2 || (judged && analysis.branchKeyword), branchEvidence),
    line('highValue', 'High-value services', 2, input.highValueNiche, input.highValueNiche ? 'High-value niche' : 'Standard-value niche'),
    line('activeCustomers', 'Appears to have active customers', 2, input.reviewCount >= t.activeReviews, `${input.reviewCount} Google reviews`),
  ]

  for (const w of weaknesses) signals.push(w)
  if (noBooking && judged) signals.push('No online booking found')
  if (manualContact && judged) signals.push('No inquiry form: contact relies on phone/email/chat')
  if (judged && analysis.bookingSignal) signals.push(`Booking signal present: ${analysis.bookingSignal}`)
  if (input.branchCount >= 2) signals.push(`Multiple locations (${input.branchCount})`)
  if (unknownSite) signals.push(unknownNote)

  return { total: breakdown.reduce((sum, l) => sum + l.points, 0), breakdown, signals }
}

/**
 * A draft opening line built from the strongest *observed* process gap (guide
 * section 8: reference a process, not the tech stack). A human reviews and
 * edits it before anything is sent.
 */
export function buildOutreachAngle(
  name: string,
  nichePlural: string,
  breakdown: ScoreLine[],
  websiteKind: WebsiteKind,
): string {
  const earned = (key: string) => (breakdown.find((l) => l.key === key)?.points ?? 0) > 0
  const noBooking = earned('noBooking')
  const manual = earned('manualContact')
  const weakness = breakdown.find((l) => l.key === 'weakness' && l.points > 0)

  let observation: string
  let opener = `I was looking through ${name}'s website and noticed`
  if (websiteKind !== 'site') {
    opener = `I came across ${name} while looking at ${nichePlural} online and noticed`
    observation = "there isn't a website for customers to book or send an inquiry through"
  } else if (noBooking && manual) {
    observation = 'your consultation process currently requires customers to contact you directly, with no online booking or inquiry form'
  } else if (noBooking) {
    observation = 'customers cannot book an appointment online'
  } else if (manual) {
    observation = 'inquiries rely on phone calls and messages rather than a structured inquiry form'
  } else if (weakness) {
    observation = `a few things on the site that may be costing you inquiries (${weakness.evidence.toLowerCase()})`
  } else {
    observation = 'the path from inquiry to appointment to follow-up could be more connected'
  }

  return (
    `${opener} ${observation}. We work with ${nichePlural} on websites, booking systems, and workflow automation. ` +
    `One thing we often help with is connecting inquiries, customer information, appointments, and follow-ups so staff don't have to manage everything manually.`
  )
}
