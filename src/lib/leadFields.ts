import type { Field, Values } from '../components/RecordDialog'
import type { Lead } from '../data/types'

/** Form fields shared by Add Lead and Edit Lead. */
export const leadFields: Field[] = [
  { name: 'company', label: 'Business name', required: true },
  { name: 'name', label: 'Contact person', half: true },
  { name: 'city', label: 'Location', placeholder: 'City', half: true },
  { name: 'email', label: 'Email', type: 'email', half: true },
  { name: 'phone', label: 'Phone', type: 'tel', half: true },
  { name: 'website', label: 'Website', placeholder: 'https://', half: true },
  { name: 'value', label: 'Estimated value', type: 'number', min: 0, half: true },
]

export const leadToValues = (lead?: Lead): Values => ({
  company: lead ? lead.company || lead.name : '',
  name: lead && lead.name !== lead.company ? lead.name : '',
  city: lead?.city ?? '',
  email: lead?.email ?? '',
  phone: lead?.phone ?? '',
  website: lead?.website ?? '',
  value: lead?.value ? String(lead.value) : '',
})

export const valuesToLead = (v: Values) => ({
  company: v.company,
  name: v.name || v.company,
  city: v.city || undefined,
  email: v.email,
  phone: v.phone,
  // People type "acme.ph"; the Leads page only links full addresses.
  website: v.website ? (/^https?:\/\//i.test(v.website) ? v.website : `https://${v.website}`) : undefined,
  value: Number(v.value) || 0,
})
