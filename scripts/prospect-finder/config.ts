// Prospect finder configuration. Niches, order and the scoring rubric come from
// "Vertex Systems: Initial Target Clients & Prospecting Guide (Philippines)".
// Edit this file to change who gets searched for, no other code needs touching.

export interface NicheConfig {
  id: string
  /** Singular, for the CRM's "company" column. */
  singular: string
  /** Plural, used in the outreach line ("We work with dental clinics on..."). */
  plural: string
  /** Google Maps search phrases; each is searched in every city. */
  queries: string[]
  /** Rubric line "High-value services +2". */
  highValue: boolean
}

// Order = the guide's "Recommended Starting Order" (section 9), then real estate
// (one of the guide's example prospects).
export const niches: NicheConfig[] = [
  { id: 'dental', singular: 'Dental clinic', plural: 'dental clinics', queries: ['dental clinic'], highValue: false },
  {
    id: 'aesthetic',
    singular: 'Aesthetic / dermatology clinic',
    plural: 'aesthetic and dermatology clinics',
    queries: ['aesthetic clinic', 'dermatology clinic'],
    highValue: true,
  },
  {
    id: 'hair-beauty',
    singular: 'Hair-transplant / beauty business',
    plural: 'hair and beauty businesses',
    queries: ['hair transplant clinic', 'beauty clinic'],
    highValue: true,
  },
  {
    id: 'construction',
    singular: 'Construction company',
    plural: 'construction companies',
    queries: ['construction company', 'general contractor'],
    highValue: true,
  },
  {
    id: 'professional',
    singular: 'Professional-service firm',
    plural: 'professional-service firms',
    queries: ['accounting firm', 'law office'],
    highValue: false,
  },
  {
    id: 'real-estate',
    singular: 'Real estate firm',
    plural: 'real estate firms',
    queries: ['real estate agency'],
    highValue: true,
  },
]

export const cities = ['Makati', 'Taguig', 'Quezon City', 'Pasig', 'Mandaluyong', 'Cebu City', 'Davao City']

export const settings = {
  /** A lead is only delivered to the CRM at or above this score (max 15). */
  minScore: 8,

  // Cost / time control. Text Search returns 20 places per page and the
  // website + phone fields are billed at Google's higher "Enterprise" tier, so
  // each run only works through a rotating slice of the niche x city grid
  // (pass --all, --niche or --city to override).
  queriesPerRun: 8,
  maxPagesPerQuery: 2,
  /** Cap on websites fetched per run, so a run always finishes quickly. */
  maxInspectionsPerRun: 120,

  // Rubric thresholds ("Established business", "Appears to have active customers").
  establishedReviews: 15,
  activeReviews: 40,

  // Politeness when fetching prospects' own websites.
  requestDelayMs: 1000,
  fetchTimeoutMs: 10_000,
  userAgent: 'VertexSystemsProspector/1.0 (+https://vertex-systems.online)',
}
