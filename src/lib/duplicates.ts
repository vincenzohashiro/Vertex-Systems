import type { Lead } from '../data/types'

// Duplicate checks for leads. The same rules run in the database
// (0007_lead_duplicates.sql), which refuses a duplicate even if the page is
// bypassed; keep the two in step.

// Words that don't tell two businesses apart: "Acme Inc." is "Acme".
const NAME_NOISE = /\b(the|inc|incorporated|corp|corporation|co|company|ltd|limited|llc|opc|enterprises?|trading)\b/g

export function normalizeName(name: string | undefined) {
  return (name ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(NAME_NOISE, ' ').replace(/\s+/g, ' ').trim()
}

export const normalizeEmail = (email: string | undefined) => (email ?? '').trim().toLowerCase()

/** The last 10 digits, so "+63 917 123 4567" and "0917-123-4567" match. Too short to trust: "". */
export function normalizePhone(phone: string | undefined) {
  const digits = (phone ?? '').replace(/\D/g, '')
  return digits.length >= 7 ? digits.slice(-10) : ''
}

// On these sites the page, not the site, is the business.
const SHARED_HOSTS = ['facebook.com', 'fb.com', 'm.facebook.com', 'instagram.com', 'linkedin.com', 'tiktok.com', 'x.com', 'twitter.com', 'linktr.ee', 'shopee.ph', 'lazada.com.ph']
// Map and search links say nothing about which business it is.
const IGNORED_HOSTS = ['google.com', 'maps.google.com', 'maps.app.goo.gl', 'goo.gl', 'g.page', 'bit.ly']

/** "https://www.Acme.ph/contact" -> "acme.ph"; "facebook.com/AcmePH" -> "facebook.com/acmeph". */
export function normalizeSite(url: string | undefined) {
  const bare = (url ?? '').trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/^www\./, '')
  const [host, firstPath = ''] = bare.split(/[/?#]/)
  if (!host || IGNORED_HOSTS.includes(host)) return ''
  if (SHARED_HOSTS.includes(host)) return firstPath ? `${host.replace(/^m\./, '')}/${firstPath}` : ''
  return host
}

export interface DuplicateMatch {
  lead: Lead
  reasons: string[]
}

type Draft = Pick<Lead, 'company' | 'name' | 'email' | 'phone' | 'website' | 'city'>

/**
 * Leads that are the same business as the draft. `same` blocks saving: same
 * email, number, website, or the same name in the same place (or with no place
 * given). `similar` is a warning only: the same name elsewhere, or one name
 * inside the other.
 */
export function findDuplicates(draft: Draft, leads: Lead[], excludeId?: string) {
  const name = normalizeName(draft.company || draft.name)
  const email = normalizeEmail(draft.email)
  const phone = normalizePhone(draft.phone)
  const site = normalizeSite(draft.website)
  const city = normalizeName(draft.city)

  const same: DuplicateMatch[] = []
  const similar: DuplicateMatch[] = []
  for (const lead of leads) {
    if (lead.id === excludeId) continue
    const reasons: string[] = []
    const otherName = normalizeName(lead.company || lead.name)
    const otherCity = normalizeName(lead.city)
    if (email && email === normalizeEmail(lead.email)) reasons.push('same email')
    if (phone && phone === normalizePhone(lead.phone)) reasons.push('same contact number')
    if (site && site === normalizeSite(lead.website)) reasons.push('same website')
    if (name && name === otherName && (!city || !otherCity || city === otherCity)) reasons.push('same business name')
    if (reasons.length > 0) {
      same.push({ lead, reasons })
      continue
    }
    if (name.length >= 4 && otherName.length >= 4) {
      if (name === otherName) similar.push({ lead, reasons: [`same name, in ${lead.city}`] })
      else if (name.includes(otherName) || otherName.includes(name)) similar.push({ lead, reasons: ['similar name'] })
    }
  }
  return { same, similar }
}
