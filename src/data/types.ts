export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Won' | 'Lost'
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
}

export interface Customer {
  id: string
  name: string
  company: string
  email: string
  phone: string
  plan: 'Starter' | 'Growth' | 'Enterprise'
  mrr: number
  since: string
  health: 'Good' | 'At Risk' | 'Churned'
  avatarColor: string
  /** The lead this customer was converted from. */
  leadId?: string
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
