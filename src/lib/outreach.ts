import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Lead } from '../data/types'
import { useCrmMode } from './crmMode'
import { errorMessage } from './errors'
import { supabase } from './supabase'

// Email outreach on leads (0009_lead_outreach.sql): who emailed a lead, the
// follow-up queue, and who has already looked at it.

/**
 * Follow-up groups, by days since the last email with no reply. Change the
 * numbers here to change the cadence; each lead sits in the last group it has
 * reached.
 */
export const FOLLOW_UP_STAGES = [
  { days: 5, label: '5 days' },
  { days: 12, label: '12 days' },
  { days: 14, label: '2 weeks' },
  { days: 30, label: '1 month' },
] as const

export interface LeadEmail {
  id: string
  leadId: string
  sentBy?: string
  sentByName: string
  kind: 'first' | 'follow_up'
  sentAt: string
}

export interface LeadView {
  leadId: string
  memberId: string
  memberName: string
  lastSeen: string
}

export type OutreachState =
  | { kind: 'to-email' }
  | { kind: 'waiting'; days: number }
  | { kind: 'follow-up'; days: number; stage: number }
  | { kind: 'replied' }
  | { kind: 'done' }

const DAY = 24 * 60 * 60 * 1000

export const daysSince = (iso: string, now = Date.now()) => Math.max(0, Math.floor((now - new Date(iso).getTime()) / DAY))

/** Where a lead stands in the email outreach. Qualified and later stages are past outreach. */
export function outreachState(lead: Lead, now = Date.now()): OutreachState {
  if (!['New', 'Contacted'].includes(lead.status)) return { kind: 'done' }
  if (lead.repliedAt) return { kind: 'replied' }
  if (!lead.emailsSent || !lead.lastEmailedAt) return { kind: 'to-email' }
  const days = daysSince(lead.lastEmailedAt, now)
  let stage = -1
  FOLLOW_UP_STAGES.forEach((s, i) => {
    if (days >= s.days) stage = i
  })
  return stage < 0 ? { kind: 'waiting', days } : { kind: 'follow-up', days, stage }
}

export const ago = (iso: string, now = Date.now()) => {
  const days = daysSince(iso, now)
  return days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`
}

export const initials = (name: string) =>
  (name.includes('@') ? name.slice(0, name.indexOf('@')) : name)
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')

// The public demo keeps its outreach in memory, like the rest of its data.
let demoEmails: LeadEmail[] = []
let demoViews: LeadView[] = []

const call = async (fn: string, args: Record<string, unknown>) => {
  if (!supabase) throw new Error('Supabase is not configured (see .env.example).')
  const { error } = await supabase.rpc(fn, args)
  if (error) throw new Error(errorMessage(error))
}

/**
 * The outreach log and who has seen each lead, plus the actions. Each action
 * saves, then reloads; onLeadsChanged reloads the leads, whose counts change.
 */
export function useLeadOutreach(
  me: { id: string; name: string },
  onLeadsChanged: () => Promise<unknown> | void,
  patchDemoLead: (id: string, patch: Partial<Lead>) => void,
  /** Teammates' current names by id. */
  names?: Map<string, string>,
) {
  const { demo } = useCrmMode()
  const client = demo ? null : supabase
  const [emails, setEmails] = useState<LeadEmail[]>(demo ? demoEmails : [])
  const [views, setViews] = useState<LeadView[]>(demo ? demoViews : [])
  // Tables from migration 0009 may not exist yet; the page still works without them.
  const [available, setAvailable] = useState(true)

  const refresh = useCallback(async () => {
    if (!client) {
      setEmails([...demoEmails])
      setViews([...demoViews])
      return
    }
    const [e, v] = await Promise.all([
      client.from('lead_emails').select('id, lead_id, sent_by, sent_by_name, kind, sent_at').order('sent_at', { ascending: false }).limit(5000),
      client.from('lead_views').select('lead_id, member_id, member_name, last_seen').limit(10000),
    ])
    if (e.error || v.error) {
      setAvailable(false)
      return
    }
    setAvailable(true)
    setEmails(
      e.data.map((r) => ({ id: r.id, leadId: r.lead_id, sentBy: r.sent_by ?? undefined, sentByName: r.sent_by_name, kind: r.kind, sentAt: r.sent_at })),
    )
    setViews(v.data.map((r) => ({ leadId: r.lead_id, memberId: r.member_id, memberName: r.member_name, lastSeen: r.last_seen })))
  }, [client])

  // Who has seen what changes as teammates work: pick it up every minute and
  // whenever someone comes back to the tab, without reloading the page.
  useEffect(() => {
    void refresh()
    if (!client) return
    const again = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    const timer = window.setInterval(again, 60_000)
    document.addEventListener('visibilitychange', again)
    window.addEventListener('focus', again)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', again)
      window.removeEventListener('focus', again)
    }
  }, [refresh, client])

  const byLead = useMemo(() => {
    const emailMap = new Map<string, LeadEmail[]>()
    for (const e of emails) emailMap.set(e.leadId, [...(emailMap.get(e.leadId) ?? []), e])
    const viewMap = new Map<string, LeadView[]>()
    // Most recent first, under each teammate's current name (the stored one is from when they looked).
    for (const v of [...views].sort((a, b) => b.lastSeen.localeCompare(a.lastSeen))) {
      const named = { ...v, memberName: names?.get(v.memberId) || v.memberName }
      viewMap.set(v.leadId, [...(viewMap.get(v.leadId) ?? []), named])
    }
    return { emails: emailMap, views: viewMap }
  }, [emails, views, names])

  const markSeen = useCallback(
    async (leadId: string) => {
      if (!client) {
        if (!demoViews.some((v) => v.leadId === leadId && v.memberId === me.id)) {
          demoViews = [...demoViews, { leadId, memberId: me.id, memberName: me.name, lastSeen: new Date().toISOString() }]
          setViews(demoViews)
        }
        return
      }
      if (!available) return
      // Counted in the last hour: no need to write again on every click.
      const mine = views.find((v) => v.leadId === leadId && v.memberId === me.id)
      if (mine && Date.now() - new Date(mine.lastSeen).getTime() < 60 * 60 * 1000) return
      try {
        await call('mark_lead_seen', { lead: leadId })
        const seen = { leadId, memberId: me.id, memberName: me.name, lastSeen: new Date().toISOString() }
        setViews((current) => [...current.filter((v) => !(v.leadId === leadId && v.memberId === me.id)), seen])
      } catch {
        // Not worth bothering anyone about.
      }
    },
    [client, available, views, me.id, me.name],
  )

  const markEmailed = useCallback(
    async (lead: Lead) => {
      if (!client) {
        const now = new Date().toISOString()
        demoEmails = [{ id: crypto.randomUUID(), leadId: lead.id, sentBy: me.id, sentByName: me.name, kind: lead.emailsSent ? 'follow_up' : 'first', sentAt: now }, ...demoEmails]
        patchDemoLead(lead.id, {
          emailsSent: (lead.emailsSent ?? 0) + 1,
          lastEmailedAt: now,
          lastEmailedByName: me.name,
          repliedAt: undefined,
          contactedAt: now,
          status: lead.status === 'New' ? 'Contacted' : lead.status,
        })
        await markSeen(lead.id)
        await refresh()
        return
      }
      await call('mark_lead_emailed', { lead: lead.id })
      await Promise.all([refresh(), onLeadsChanged()])
    },
    [client, me.id, me.name, patchDemoLead, markSeen, refresh, onLeadsChanged],
  )

  const undoEmail = useCallback(
    async (lead: Lead) => {
      if (!client) {
        const latest = demoEmails.find((e) => e.leadId === lead.id)
        if (!latest) return
        demoEmails = demoEmails.filter((e) => e !== latest)
        const next = demoEmails.find((e) => e.leadId === lead.id)
        patchDemoLead(lead.id, { emailsSent: Math.max(0, (lead.emailsSent ?? 1) - 1), lastEmailedAt: next?.sentAt, lastEmailedByName: next?.sentByName })
        await refresh()
        return
      }
      await call('undo_lead_email', { lead: lead.id })
      await Promise.all([refresh(), onLeadsChanged()])
    },
    [client, patchDemoLead, refresh, onLeadsChanged],
  )

  const markReplied = useCallback(
    async (lead: Lead, replied: boolean) => {
      if (!client) {
        patchDemoLead(lead.id, { repliedAt: replied ? new Date().toISOString() : undefined })
        return
      }
      await call('mark_lead_replied', { lead: lead.id, replied })
      await onLeadsChanged()
    },
    [client, patchDemoLead, onLeadsChanged],
  )

  return { available, emailsFor: (id: string) => byLead.emails.get(id) ?? [], viewsFor: (id: string) => byLead.views.get(id) ?? [], markSeen, markEmailed, undoEmail, markReplied }
}
