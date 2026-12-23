export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Won' | 'Lost'
/** Customers can be billed in pesos, US dollars or euros. */
export type Currency = 'PHP' | 'USD' | 'EUR'
export type LeadPriority = 'Low' | 'Medium' | 'High'

// One line of the prospect score, so a human can see *why* a lead scored what
// it did (the guide says to inspect a business before contacting it).
export interface ScoreLine {
  key: string
  label: string
  points: number
  max: number
  evidence: string
}

export interface Lead {
  id: string
  name: string
  company: string
  email: string
  phone: string
  status: LeadStatus
  source: string
  value: number
  owner: string
  createdAt: string

  // Filled by the prospect finder (scripts/prospect-finder); absent on leads
  // added by hand.
  placeId?: string
  niche?: string
  city?: string
  website?: string
  address?: string
  prospectScore?: number
  scoreBreakdown?: ScoreLine[]
  signals?: string[]
  outreachAngle?: string
  // Tracked by the team while working a lead.
  contactedAt?: string
  nextAction?: string
  outcome?: string
  // Set on manually-added leads (the Add Lead page) to flag how soon the
  // assistant working the Leads page should reach out.
  priority?: LeadPriority
  /** What the person wrote on the website's inquiry form. */
  message?: string
  // Research from the Add Lead page (0006_lead_research.sql). Industry is
  // stored in niche, the lead score in prospectScore.
  businessNeeds?: string[]
  recommendedServices?: string[]
  researchSources?: string[]
  researchNotes?: string
  // Who put the lead in, for commission. The database sets these to the
  // signed-in person on insert; only an admin can change them later. Leads from
  // the website form or the prospect finder have nobody.
  addedBy?: string
  addedByName?: string
  // Email outreach (0009_lead_outreach.sql), kept by the database: how many
  // emails the team has marked as sent, the latest one, and whether they replied.
  emailsSent?: number
  lastEmailedAt?: string
  lastEmailedByName?: string
  repliedAt?: string
}

export interface Customer {
  id: string
  name: string
  company: string
  email: string
  phone: string
  plan: 'Starter' | 'Growth' | 'Enterprise'
  mrr: number
  /** What mrr is billed in. Absent means the CRM's default (pesos; dollars in the demo). */
  currency?: Currency
  since: string
  health: 'Good' | 'At Risk' | 'Churned'
  avatarColor: string
  /** The lead this customer was converted from. */
  leadId?: string
}

/** What a customer was asked to pay (0011_billing.sql). */
export interface Invoice {
  id: string
  customerId: string
  /** Filled in by the database, e.g. INV-0007. */
  number?: string
  amount: number
  currency: Currency
  issuedOn: string
  dueOn: string
  note?: string
  createdByName?: string
  createdAt?: string
}

/** Money received against one invoice, in the invoice's currency. */
export interface Payment {
  id: string
  invoiceId: string
  amount: number
  paidOn: string
  method?: string
  note?: string
  recordedBy?: string
  recordedByName?: string
  createdAt?: string
}

export type AppointmentType = 'Call' | 'Demo' | 'Meeting' | 'Follow-up'

export interface Appointment {
  id: string
  title: string
  with: string
  type: AppointmentType
  date: string
  time: string
  duration: number
  location: string
}

export type TaskPriority = 'Low' | 'Medium' | 'High'

export interface Task {
  id: string
  title: string
  relatedTo: string
  priority: TaskPriority
  dueDate?: string
  done: boolean
  assignee: string
}

export interface Note {
  id: string
  title: string
  body: string
  relatedTo: string
  author: string
  createdAt: string
  tags: string[]
}

export type ActivityType = 'lead' | 'customer' | 'task' | 'note' | 'appointment' | 'deal'

export interface ActivityItem {
  id: string
  type: ActivityType
  message: string
  actor: string
  timestamp: string
}

/** An expense, or income that isn't an invoice payment (0012_finance.sql). Admins only. */
export interface FinanceEntry {
  id: string
  kind: 'expense' | 'income'
  entryDate: string
  amount: number
  currency: Currency
  category: string
  description?: string
  method?: string
  note?: string
  recordedByName?: string
  createdAt?: string
}
