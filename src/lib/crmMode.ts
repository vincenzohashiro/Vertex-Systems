import { createContext, useContext } from 'react'

// The CRM pages run in two places:
//  - /systems/crm : the team's real CRM (login + live Supabase data when configured)
//  - /demo/crm    : the public portfolio demo, always on the bundled sample data,
//                   never reading or writing the database, no login.
export interface CrmMode {
  demo: boolean
  base: string
}

export const REAL_CRM: CrmMode = { demo: false, base: '/systems/crm' }
export const DEMO_CRM: CrmMode = { demo: true, base: '/demo/crm' }

export const CrmModeContext = createContext<CrmMode>(REAL_CRM)

export function useCrmMode() {
  return useContext(CrmModeContext)
}

/** Builds a CRM link for the current mode: crmPath('/leads') -> '/demo/crm/leads' in the demo. */
export function useCrmPath() {
  const { base } = useCrmMode()
  return (sub = '') => `${base}${sub}`
}
