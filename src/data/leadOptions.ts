// Choices on the Add Lead form. Edit freely: a lead keeps whatever was chosen
// when it was saved, even if an option is renamed or removed later.
import { capabilityLayers } from './marketing'

export interface IndustryGroup {
  sector: string
  industries: { name: string; highValue?: boolean }[]
}

/** Also listed in the client guidelines; highValue earns the "High-value services" points. */
export const industryGroups: IndustryGroup[] = [
  {
    sector: 'Health and beauty',
    industries: [
      { name: 'Aesthetic and dermatology clinic', highValue: true },
      { name: 'Hair transplant and hair clinic', highValue: true },
      { name: 'Dental clinic' },
      { name: 'Medical clinic or diagnostic center' },
      { name: 'Salon, spa or wellness center' },
      { name: 'Veterinary clinic' },
    ],
  },
  {
    sector: 'Property and construction',
    industries: [
      { name: 'Construction and engineering', highValue: true },
      { name: 'Real estate agency or developer', highValue: true },
      { name: 'Property management' },
      { name: 'Architecture and interior design' },
    ],
  },
  {
    sector: 'Professional services',
    industries: [
      { name: 'Accounting and bookkeeping' },
      { name: 'Law office' },
      { name: 'Consulting' },
      { name: 'Insurance and financial services' },
      { name: 'Recruitment and staffing' },
      { name: 'Marketing or creative agency' },
    ],
  },
  {
    sector: 'Trade and operations',
    industries: [
      { name: 'Logistics and transportation' },
      { name: 'Manufacturing' },
      { name: 'Distribution and wholesale' },
      { name: 'Retail shop' },
      { name: 'E-commerce' },
      { name: 'Car services, rental or dealership' },
    ],
  },
  {
    sector: 'Hospitality, education and leisure',
    industries: [
      { name: 'Restaurant or food business' },
      { name: 'Hotel, resort or event venue' },
      { name: 'Travel agency' },
      { name: 'School, training or review center' },
      { name: 'Gym, sports or fitness studio' },
    ],
  },
]

export const OTHER = 'Other'

export const businessNeeds = [
  'New or redesigned website',
  'Online booking and appointments',
  'Inquiry and lead capture forms',
  'Online store or online payments',
  'CRM for leads and customers',
  'Automated follow-ups and reminders',
  'Replace spreadsheets and paper records',
  'Point of sale',
  'Inventory and order tracking',
  'Staff scheduling and time tracking',
  'Project, job or document tracking',
  'Dashboards and reports',
  'Connect the tools they already use',
  'Customer portal or member accounts',
  'Mobile app',
  'AI chat assistant or lead scoring',
  'Connected device or equipment monitoring',
]

/** The services on the public site's "Our solutions" section, plus other work the team takes on. */
export const vertexServices = [
  ...capabilityLayers.flatMap((layer) => layer.services.map((service) => service.name)),
  'Marketing and SEO',
  'Outsourcing staff work',
  OTHER,
]

export const researchSources = [
  'Google Maps / Business Profile',
  'Google reviews',
  'Company website',
  'Facebook page',
  'Instagram',
  'LinkedIn',
  'TikTok',
  'Online directory',
  'Job postings',
  'News or press',
  'Event or expo',
  'Visited in person',
  'Phone call',
  'Referral',
  'Prospect finder',
  'Outsourcing staff work',
  OTHER,
]

/** Lead score bands, out of 15 (see the client guidelines). */
export const scoreBands = [
  { min: 12, max: 15, label: '12 to 15', priority: 'High' },
  { min: 8, max: 11, label: '8 to 11', priority: 'Medium' },
  { min: 0, max: 7, label: '0 to 7', priority: 'Low' },
] as const

export const priorityForScore = (score: number) => scoreBands.find((band) => score >= band.min)!.priority
