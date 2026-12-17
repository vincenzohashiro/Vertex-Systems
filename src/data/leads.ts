import type { Lead } from './types'

const rows: Lead[] = [
  { id: 'L-1001', name: 'Ava Chen', company: 'Northwind Traders', email: 'ava.chen@northwind.com', phone: '(206) 555-0142', status: 'New', source: 'Website', value: 8500, owner: 'Jordan Lee', createdAt: '2026-08-28' },
  { id: 'L-1002', name: 'Marcus Webb', company: 'Contoso Retail', email: 'marcus.webb@contoso.com', phone: '(312) 555-0187', status: 'Contacted', source: 'Referral', value: 22000, owner: 'Priya Nair', createdAt: '2026-08-25' },
  { id: 'L-1003', name: 'Sofia Ramirez', company: 'Fabrikam Inc', email: 'sofia.r@fabrikam.com', phone: '(415) 555-0103', status: 'Qualified', source: 'LinkedIn', value: 15400, owner: 'Jordan Lee', createdAt: '2026-08-20' },
  { id: 'L-1004', name: 'Daniel Osei', company: 'Adatum Corp', email: 'daniel.osei@adatum.com', phone: '(646) 555-0176', status: 'Proposal', source: 'Trade Show', value: 41000, owner: 'Priya Nair', createdAt: '2026-08-15' },
  { id: 'L-1005', name: 'Grace Kim', company: 'Tailspin Toys', email: 'grace.kim@tailspin.com', phone: '(213) 555-0129', status: 'New', source: 'Website', value: 6200, owner: 'Marcus Alvarado', createdAt: '2026-09-01' },
  { id: 'L-1006', name: 'Liam O\'Brien', company: 'Wide World Importers', email: 'liam.obrien@wwi.com', phone: '(617) 555-0198', status: 'Lost', source: 'Cold Outreach', value: 9800, owner: 'Marcus Alvarado', createdAt: '2026-08-10' },
  { id: 'L-1007', name: 'Priya Patel', company: 'Litware Inc', email: 'priya.patel@litware.com', phone: '(720) 555-0154', status: 'Qualified', source: 'Referral', value: 18700, owner: 'Jordan Lee', createdAt: '2026-08-22' },
  { id: 'L-1008', name: 'Ethan Brooks', company: 'Proseware', email: 'ethan.brooks@proseware.com', phone: '(305) 555-0111', status: 'Contacted', source: 'Website', value: 12300, owner: 'Priya Nair', createdAt: '2026-08-29' },
]

// Leads the sample team typed in themselves carry their name, so the demo's
// "Added by" column and commission summary have something to show.
export const leads: Lead[] = rows.map((lead) =>
  lead.source === 'Website' ? lead : { ...lead, addedBy: sampleMemberId(lead.owner), addedByName: lead.owner },
)

export function sampleMemberId(name: string) {
  return `sample-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`
}
