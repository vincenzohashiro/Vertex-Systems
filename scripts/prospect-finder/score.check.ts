// Fixture-based check of the scoring rubric and robots.txt parser (the repo has
// no test runner). Run: npm run find-leads:check
import assert from 'node:assert/strict'
import { robotsAllows, type SiteAnalysis } from './inspect.ts'
import { buildOutreachAngle, scoreProspect, type ScoreInput } from './score.ts'

const thresholds = { establishedReviews: 15, activeReviews: 40 }
const YEAR = 2026

const goodSite: SiteAnalysis = {
  status: 'ok',
  https: true,
  viewport: true,
  copyrightYear: 2026,
  textLength: 4000,
  bookingSignal: 'Calendly link',
  inquiryForm: true,
  chatLinks: false,
  emails: [],
  serviceLinkCount: 6,
  branchKeyword: false,
  clientRendered: false,
}

const points = (input: ScoreInput, key: string) =>
  scoreProspect(input, thresholds, YEAR).breakdown.find((l) => l.key === key)!.points

// A polished, well-connected business scores low: nothing to fix.
const polished: ScoreInput = { reviewCount: 10, highValueNiche: false, branchCount: 1, websiteKind: 'site', analysis: goodSite }
const polishedResult = scoreProspect(polished, thresholds, YEAR)
assert.equal(polishedResult.total, 1 + 1, 'polished: only "professional website" (+1) and multiple services (+1)')

// Every rubric line, one at a time.
assert.equal(points({ ...polished, reviewCount: 15 }, 'established'), 1)
assert.equal(points({ ...polished, reviewCount: 14 }, 'established'), 0)
assert.equal(points({ ...polished, reviewCount: 40 }, 'activeCustomers'), 2)
assert.equal(points({ ...polished, reviewCount: 39 }, 'activeCustomers'), 0)
assert.equal(points({ ...polished, highValueNiche: true }, 'highValue'), 2)
assert.equal(points({ ...polished, branchCount: 3 }, 'multipleBranches'), 2)
assert.equal(points({ ...polished, analysis: { ...goodSite, branchKeyword: true } }, 'multipleBranches'), 2)
assert.equal(points({ ...polished, analysis: { ...goodSite, bookingSignal: null } }, 'noBooking'), 2)
assert.equal(points({ ...polished, analysis: { ...goodSite, inquiryForm: false } }, 'manualContact'), 2)
assert.equal(points({ ...polished, analysis: { ...goodSite, serviceLinkCount: 3 } }, 'multipleServices'), 0)
assert.equal(points({ ...polished, analysis: { ...goodSite, https: false } }, 'weakness'), 2)
assert.equal(points({ ...polished, analysis: { ...goodSite, https: false } }, 'professionalSite'), 0)
assert.equal(points({ ...polished, analysis: { ...goodSite, viewport: false } }, 'weakness'), 2)
assert.equal(points({ ...polished, analysis: { ...goodSite, copyrightYear: 2022 } }, 'weakness'), 2)
assert.equal(points({ ...polished, analysis: { ...goodSite, copyrightYear: 2024 } }, 'weakness'), 0)

// The best possible prospect hits the guide's maximum of 15.
const perfect = scoreProspect(
  {
    reviewCount: 100,
    highValueNiche: true,
    branchCount: 2,
    websiteKind: 'site',
    analysis: { ...goodSite, bookingSignal: null, inquiryForm: false, copyrightYear: 2019 },
  },
  thresholds,
  YEAR,
)
// A site that looks professional (HTTPS, mobile, real content) yet is stale and has no
// booking or inquiry form earns both the "professional" and "weakness" lines.
assert.equal(perfect.total, 15)
assert.equal(perfect.breakdown.reduce((s, l) => s + l.max, 0), 15, 'rubric maxima sum to 15')

// No website: booking + manual contact + weakness all fire; no site-derived credit.
const noSite = scoreProspect({ reviewCount: 60, highValueNiche: true, branchCount: 1, websiteKind: 'none', analysis: null }, thresholds, YEAR)
assert.equal(noSite.total, 1 + 2 + 2 + 2 + 2 + 2) // established, weakness, booking, manual, highValue, active
assert.equal(noSite.breakdown.find((l) => l.key === 'professionalSite')!.points, 0)

// A blocked or unreachable site never earns "no booking" / "manual contact" points by guesswork.
const blocked = scoreProspect(
  { reviewCount: 0, highValueNiche: false, branchCount: 1, websiteKind: 'site', analysis: { ...goodSite, status: 'blocked' } },
  thresholds,
  YEAR,
)
assert.equal(blocked.total, 0)

// A JavaScript-rendered site (empty HTML shell) is "unknown", never "absent": no booking /
// contact-form / service points are awarded by guesswork, and the lead says why.
const spaInput: ScoreInput = {
  reviewCount: 0,
  highValueNiche: false,
  branchCount: 1,
  websiteKind: 'site',
  analysis: { ...goodSite, bookingSignal: null, inquiryForm: false, serviceLinkCount: 0, textLength: 300, clientRendered: true },
}
assert.equal(points(spaInput, 'noBooking'), 0)
assert.equal(points(spaInput, 'manualContact'), 0)
assert.equal(points(spaInput, 'multipleServices'), 0)
assert.equal(points(spaInput, 'professionalSite'), 1, 'an HTTPS, mobile-ready app is still a professional site')
assert.match(scoreProspect(spaInput, thresholds, YEAR).signals.join(' '), /JavaScript/)

// Outreach angle references a process, not a tech stack.
const angle = buildOutreachAngle('Acme Dental', 'dental clinics', scoreProspect({ ...polished, analysis: { ...goodSite, bookingSignal: null, inquiryForm: false } }, thresholds, YEAR).breakdown, 'site')
assert.match(angle, /Acme Dental/)
assert.match(angle, /online booking or inquiry form/)

// robots.txt
assert.equal(robotsAllows('', '/', 'VertexSystemsProspector/1.0'), true)
assert.equal(robotsAllows('User-agent: *\nDisallow: /', '/', 'VertexSystemsProspector/1.0'), false)
assert.equal(robotsAllows('User-agent: *\nDisallow: /admin', '/contact', 'VertexSystemsProspector/1.0'), true)
assert.equal(robotsAllows('User-agent: *\nDisallow: /\nAllow: /contact', '/contact', 'VertexSystemsProspector/1.0'), true)
assert.equal(robotsAllows('User-agent: vertexsystemsprospector\nDisallow: /\n\nUser-agent: *\nAllow: /', '/', 'VertexSystemsProspector/1.0'), false)

console.log('Prospect finder checks passed.')
