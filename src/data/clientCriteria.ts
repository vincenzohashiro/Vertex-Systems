// Who makes a good Vertex Systems client: the guidelines shown beside the Add
// Lead form. The scored list is the same 15-point rubric the prospect finder
// uses (scripts/prospect-finder/score.ts): keep labels and points in step with
// it, so the team judges hand-added leads the way found leads are scored.

export const offer =
  'We build websites, custom applications, business systems and automated workflows that save businesses time and cut manual work.'

export interface ScoredCriterion {
  key: string
  label: string
  points: number
  hint: string
}

export const scoredCriteria: { group: string; items: ScoredCriterion[] }[] = [
  {
    group: 'The business',
    items: [
      { key: 'established', label: 'Established business', points: 1, hint: '15+ Google reviews, or open for 2+ years' },
      { key: 'activeCustomers', label: 'Appears to have active customers', points: 2, hint: '40+ reviews, recent posts or a busy page' },
      { key: 'multipleServices', label: 'Multiple services', points: 1, hint: 'Four or more distinct services or products' },
      { key: 'multipleBranches', label: 'Multiple branches', points: 2, hint: 'More than one branch, site or service area' },
      { key: 'highValue', label: 'High-value services', points: 2, hint: 'Each sale is worth a lot, such as clinics, construction or property' },
    ],
  },
  {
    group: 'Their website and contact',
    items: [
      { key: 'professionalSite', label: 'Professional website', points: 1, hint: 'Loads securely (https) and works on a phone' },
      { key: 'weakness', label: 'Website has an obvious weakness', points: 2, hint: 'No website, Facebook only, outdated, slow or broken' },
      { key: 'noBooking', label: 'No online booking', points: 2, hint: 'Customers must call or message to book or buy' },
      { key: 'manualContact', label: 'Manual consultation / contact process', points: 2, hint: 'No inquiry form: phone, chat or email only' },
    ],
  },
]

export const MAX_SCORE = scoredCriteria.flatMap((g) => g.items).reduce((sum, c) => sum + c.points, 0)

/** Strong signs that carry no points. */
export const extraSigns: { group: string; items: string[] }[] = [
  {
    group: 'How they work today',
    items: [
      'Runs on spreadsheets, paper or group chats',
      'Types the same information into several tools',
      "Uses tools that don't connect to each other",
      'Replies to inquiries slowly, or reviews mention missed messages',
      'Takes bookings or schedules by phone or Messenger',
      'Tracks stock, orders or jobs by hand',
      'Checks payments by hand (bank transfer screenshots, cash logs)',
      'Sends follow-ups and reminders by hand',
      'Builds reports by hand every week or month',
      'Has equipment or devices that could be monitored or connected',
    ],
  },
  {
    group: 'Ready to buy',
    items: [
      'Growing: hiring, opening a branch or adding services',
      'Spends on marketing (ads, promotions, sponsored posts)',
      'We can reach the owner or a manager who decides',
      'Has outgrown the software it uses now',
      'Was referred to us, or contacted us first',
    ],
  },
]

export const skipIf = [
  'Closed, or no sign of activity in the past year',
  'A one-person side business with no budget',
  'Already runs a modern, connected system and is happy with it',
  'A software or web agency (a competitor)',
  'Asks for anything illegal or deceptive: fake reviews, spam, copied designs',
  'No way to reach anyone who makes decisions',
]

export { industryGroups, scoreBands } from './leadOptions'

export const beforeYouAdd = [
  'Search the Leads page first, so nobody contacts the same business twice.',
  'Only record contact details the business publishes itself, never personal numbers or emails found elsewhere.',
]
