import { Check, ChevronDown, ChevronRight, Copy, ExternalLink, Mail, MessageSquareReply, SlidersHorizontal, Undo2, UserPlus } from 'lucide-react'
import { Fragment, useEffect, useMemo, useState, type FocusEvent } from 'react'
import { Link } from 'react-router-dom'
import { LeadDialog } from '../components/LeadForm'
import { convertLead, useBackendConfigured, useCustomers, useLeads } from '../lib/crmCollections'
import { useCrmPath } from '../lib/crmMode'
import { errorMessage } from '../lib/errors'
import { today, useMoney } from '../lib/format'
import { shortName, useMe, useTeamMembers } from '../lib/team'
import { useMediaQuery } from '../lib/useMediaQuery'
import { ago, FOLLOW_UP_STAGES, initials, outreachState, useLeadOutreach, type LeadEmail, type LeadView } from '../lib/outreach'
import type { Lead, LeadPriority, LeadStatus } from '../data/types'
import { Badge, Card, ErrorNote } from '../components/ui'

const statuses: (LeadStatus | 'All')[] = ['All', 'New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost']
const leadStatuses: LeadStatus[] = ['New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost']
const priorities: (LeadPriority | 'All')[] = ['All', 'High', 'Medium', 'Low']
const leadPriorities: LeadPriority[] = ['Low', 'Medium', 'High']

type Sort = 'score' | 'newest'
type View = 'all' | 'to-email' | 'follow-up'

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'

const isHttpUrl = (url: string) => /^https?:\/\//i.test(url)

function ScorePill({ score }: { score?: number }) {
  if (score === undefined) return <span className="text-slate-300 dark:text-slate-600">-</span>
  const tone =
    score >= 12
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
      : score >= 8
        ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300'
        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
  return (
    <span className={`inline-flex min-w-[3rem] justify-center rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}>
      {score}/15
    </span>
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        } catch {
          // Clipboard can be blocked (insecure context / permissions); the text is still selectable.
        }
      }}
      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

interface OutreachProps {
  available: boolean
  emails: LeadEmail[]
  views: LeadView[]
  /** The signed-in member, shown as "You" in the seen-by list. */
  meId: string
  /** The latest email can be taken back by whoever marked it, or an admin. */
  canUndo: boolean
  onEmailed: () => Promise<void>
  onUndo: () => Promise<void>
  onReplied: (replied: boolean) => Promise<void>
}

interface LeadDetailProps {
  lead: Lead
  team: string[]
  isCustomer: boolean
  outreach: OutreachProps
  onPatch: (patch: Partial<Omit<Lead, 'id'>>) => void
  onEdit: () => void
  onConvert: () => Promise<void>
}

/** Phone numbers as typed or imported: "'+63 46 686 3672; +63 917 712 5234" (a
 * spreadsheet's leading apostrophe, several numbers). Shows the first number
 * and how many more; all of them on hover and in the lead's details. */
function phoneNumbers(phone?: string) {
  return (phone ?? '')
    .split(/\s*[;,/|]\s*|\s{2,}|\n/)
    .map((p) => p.replace(/^['"\s]+|['"\s]+$/g, ''))
    .filter(Boolean)
}

/** When a lead was added: "Dec 27, 2026" plus "Today", "3 days ago" and so on, by the viewer's own days. */
function addedWhen(createdAt?: string) {
  const date = createdAt ? new Date(createdAt) : null
  if (!date || Number.isNaN(date.getTime())) return null
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((day(new Date()) - day(date)) / 86_400_000)
  const ago =
    days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : days < 7 ? `${days} days ago` : days < 60 ? `${Math.floor(days / 7)} week${days < 14 ? '' : 's'} ago` : ''
  return {
    date: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
    short: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    ago,
    full: date.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }),
  }
}

function PhoneLine({ phone }: { phone?: string }) {
  const numbers = phoneNumbers(phone)
  if (!numbers.length) return null
  return (
    <p className="mt-0.5 flex w-[13rem] items-center gap-1.5 text-xs text-slate-400" title={numbers.join('\n')}>
      <span className="truncate">{numbers[0]}</span>
      {numbers.length > 1 && (
        <span className="shrink-0 rounded bg-slate-100 px-1 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          +{numbers.length - 1}
        </span>
      )}
    </p>
  )
}

/** "Seen by" as initials, full names on hover and for screen readers. */
function SeenBy({ views, max = 4 }: { views: LeadView[]; max?: number }) {
  if (views.length === 0) return null
  const names = views.map((v) => shortName(v.memberName))
  return (
    <span className="relative inline-flex items-center gap-1" title={`Seen by ${names.join(', ')}`}>
      <span className="sr-only">Seen by {names.join(', ')}</span>
      <span aria-hidden className="flex -space-x-1.5">
        {views.slice(0, max).map((v) => (
          <span
            key={v.memberId}
            className="grid h-5 w-5 place-items-center rounded-full border-2 border-white bg-slate-200 text-[9px] font-bold text-slate-700 dark:border-slate-900 dark:bg-slate-700 dark:text-slate-200"
          >
            {initials(v.memberName)}
          </span>
        ))}
      </span>
      {views.length > max && <span aria-hidden className="text-[10px] text-slate-400">+{views.length - max}</span>}
    </span>
  )
}

/** The outreach summary used in the table, the cards and the follow-up queue. */
function OutreachLine({ lead }: { lead: Lead }) {
  if (lead.repliedAt) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
        <MessageSquareReply size={12} aria-hidden />
        Replied {ago(lead.repliedAt)}
      </span>
    )
  }
  if (!lead.emailsSent || !lead.lastEmailedAt) return <span className="text-xs text-slate-400">Not emailed</span>
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1 text-xs text-slate-600 dark:text-slate-300">
      <Mail size={12} aria-hidden className="text-blue-500" />
      <span className="font-medium">{lead.emailsSent === 1 ? 'Emailed' : `Emailed ${lead.emailsSent}×`}</span>
      <span className="text-slate-400">
        · {lead.lastEmailedByName ? `${shortName(lead.lastEmailedByName)}, ` : ''}
        {ago(lead.lastEmailedAt)}
      </span>
    </span>
  )
}

function OutreachPanel({ lead, outreach }: { lead: Lead; outreach: OutreachProps }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = (action: () => Promise<void>) => async () => {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(errorMessage(e))
    }
    setBusy(false)
  }
  const state = outreachState(lead)
  const sent = lead.emailsSent ?? 0
  // Oldest first, numbered: First email, Follow-up 1, Follow-up 2...
  const history = [...outreach.emails].reverse()

  if (!outreach.available) {
    return (
      <p className="text-xs text-slate-400">
        Email tracking switches on once migration 0009_lead_outreach.sql has been run in Supabase.
      </p>
    )
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <OutreachLine lead={lead} />
        {state.kind === 'follow-up' && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
            Follow-up due · {FOLLOW_UP_STAGES[state.stage].label}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy || state.kind === 'done'}
          onClick={run(outreach.onEmailed)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50"
        >
          <Mail size={13} aria-hidden />
          {sent === 0 ? 'Mark as emailed' : 'Mark follow-up sent'}
        </button>
        {sent > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={run(() => outreach.onReplied(!lead.repliedAt))}
            aria-pressed={Boolean(lead.repliedAt)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium disabled:opacity-50 ${
              lead.repliedAt
                ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <MessageSquareReply size={13} aria-hidden />
            {lead.repliedAt ? 'Replied' : 'They replied'}
          </button>
        )}
      </div>
      {state.kind === 'done' && sent === 0 && (
        <p className="text-xs text-slate-400">This lead is past the emailing stage ({lead.status}).</p>
      )}
      {history.length > 0 && (
        <ol className="space-y-1 border-l border-slate-200 pl-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
          {history.map((email, i) => (
            <li key={email.id} className="flex flex-wrap items-center gap-x-1.5">
              <span className="font-medium text-slate-700 dark:text-slate-200">{i === 0 ? 'First email' : `Follow-up ${i}`}</span>
              <span>
                · {shortName(email.sentByName)} · {new Date(email.sentAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
              </span>
              {i === history.length - 1 && outreach.canUndo && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={run(outreach.onUndo)}
                  className="inline-flex items-center gap-0.5 text-blue-600 hover:underline disabled:opacity-50 dark:text-blue-400"
                >
                  <Undo2 size={11} aria-hidden />
                  Undo
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
      {outreach.views.length > 0 && (
        <div className="text-xs">
          <p className="text-slate-400">
            Seen by {outreach.views.length} {outreach.views.length === 1 ? 'person' : 'people'}
          </p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {outreach.views.map((v) => (
              <li
                key={v.memberId}
                title={`Last looked ${new Date(v.lastSeen).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white py-0.5 pl-0.5 pr-2.5 dark:border-slate-700 dark:bg-slate-900"
              >
                <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full bg-slate-200 text-[9px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                  {initials(v.memberName)}
                </span>
                <span className="font-medium text-slate-700 dark:text-slate-200">{v.memberId === outreach.meId ? 'You' : shortName(v.memberName)}</span>
                <span className="text-slate-400">{ago(v.lastSeen)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  )
}

function LeadDetail({ lead, team, isCustomer, outreach, onPatch, onEdit, onConvert }: LeadDetailProps) {
  const [converting, setConverting] = useState(false)
  const mailto = lead.email
    ? `mailto:${lead.email}${lead.outreachAngle ? `?body=${encodeURIComponent(lead.outreachAngle)}` : ''}`
    : null
  const commitText = (field: 'nextAction' | 'outcome') => (e: FocusEvent<HTMLInputElement>) => {
    const value = e.target.value.trim()
    if (value !== (lead[field] ?? '')) onPatch({ [field]: value })
  }

  return (
    <div className="grid gap-6 bg-slate-50/60 px-4 py-4 text-sm dark:bg-slate-800/30 lg:grid-cols-2">
      <div className="space-y-4">
        {lead.scoreBreakdown && lead.scoreBreakdown.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Why this score</h3>
            <ul className="space-y-1.5">
              {lead.scoreBreakdown.map((line) => (
                <li key={line.key} className="flex gap-2">
                  <span
                    className={`w-9 shrink-0 text-right text-xs font-semibold tabular-nums ${
                      line.points > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-300 dark:text-slate-600'
                    }`}
                  >
                    +{line.points}/{line.max}
                  </span>
                  <span className="text-slate-600 dark:text-slate-300">
                    <span className="font-medium">{line.label}</span>
                    <span className="text-slate-400"> · {line.evidence}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {(lead.createdAt || lead.addedByName || lead.niche || lead.businessNeeds || lead.recommendedServices || lead.researchSources || lead.researchNotes) && (
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Research</h3>
            <dl className="space-y-1.5 text-slate-600 dark:text-slate-300">
              {[
                ['Added on', addedWhen(lead.createdAt)?.full],
                ['Added by', lead.addedByName],
                ['Industry', lead.niche],
                ['Possible needs', lead.businessNeeds?.join(', ')],
                ['Recommended', lead.recommendedServices?.join(', ')],
                ['Sources', lead.researchSources?.join(', ')],
              ]
                .filter(([, value]) => value)
                .map(([term, value]) => (
                  <div key={term} className="flex gap-2">
                    <dt className="w-28 shrink-0 text-slate-400">{term}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
            </dl>
            {lead.researchNotes && (
              <p className="mt-2 whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-white p-3 leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                {lead.researchNotes}
              </p>
            )}
          </div>
        )}

        {lead.message && (
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Their message</h3>
            <p className="whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-white p-3 leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
              {lead.message}
            </p>
          </div>
        )}

        {lead.signals && lead.signals.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Observed</h3>
            <ul className="list-inside list-disc space-y-1 text-slate-600 dark:text-slate-300">
              {lead.signals.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        )}

        {lead.outreachAngle && (
          <div>
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Draft opening line</h3>
              <CopyButton text={lead.outreachAngle} />
            </div>
            <p className="rounded-lg border border-slate-200 bg-white p-3 leading-relaxed text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              {lead.outreachAngle}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Auto-drafted from what the scan saw. Check the site yourself and edit before sending.
            </p>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Email outreach</h3>
          <OutreachPanel lead={lead} outreach={outreach} />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Contact</h3>
            <button type="button" onClick={onEdit} className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
              Edit details
            </button>
          </div>
          <dl className="space-y-1 text-slate-600 dark:text-slate-300">
            {lead.website && (
              <div className="flex gap-2">
                <dt className="w-16 shrink-0 text-slate-400">Website</dt>
                <dd className="min-w-0 truncate">
                  {isHttpUrl(lead.website) ? (
                    <a
                      href={lead.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {lead.website.replace(/^https?:\/\//i, '')}
                      <ExternalLink size={12} />
                    </a>
                  ) : (
                    lead.website
                  )}
                </dd>
              </div>
            )}
            {lead.address && (
              <div className="flex gap-2">
                <dt className="w-16 shrink-0 text-slate-400">Address</dt>
                <dd>{lead.address}</dd>
              </div>
            )}
            <div className="flex gap-2">
              <dt className="w-16 shrink-0 text-slate-400">Email</dt>
              <dd>
                {mailto ? (
                  <a href={mailto} className="text-blue-600 hover:underline dark:text-blue-400">
                    {lead.email}
                  </a>
                ) : (
                  <span className="text-slate-400">None found publicly. Try the contact page or call.</span>
                )}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-16 shrink-0 text-slate-400">Phone</dt>
              <dd>
                {phoneNumbers(lead.phone).length ? (
                  phoneNumbers(lead.phone).map((n) => (
                    <a key={n} href={`tel:${n.replace(/[^\d+]/g, '')}`} className="block hover:underline">
                      {n}
                    </a>
                  ))
                ) : (
                  <span className="text-slate-400">None listed</span>
                )}
              </dd>
            </div>
          </dl>
        </div>

        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Tracking</h3>
          <div className="space-y-2">
            <select
              value={lead.status}
              onChange={(e) => onPatch({ status: e.target.value as LeadStatus })}
              className={inputClass}
              aria-label="Status"
            >
              {leadStatuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select
              value={lead.priority ?? ''}
              onChange={(e) => onPatch({ priority: (e.target.value || undefined) as LeadPriority | undefined })}
              className={inputClass}
              aria-label="Priority"
            >
              <option value="">No priority set</option>
              {leadPriorities.map((p) => (
                <option key={p} value={p}>
                  {p} priority
                </option>
              ))}
            </select>
            <select value={lead.owner} onChange={(e) => onPatch({ owner: e.target.value })} className={inputClass} aria-label="Owner">
              <option value="">Unassigned</option>
              {[...new Set([...team, lead.owner].filter(Boolean))].map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            {lead.contactedAt && (
              <p className="text-xs text-slate-400">Last contacted {new Date(lead.contactedAt).toLocaleDateString()}</p>
            )}
            <input
              key={`next-${lead.id}-${lead.nextAction ?? ''}`}
              type="text"
              placeholder="Next action (e.g. follow up Friday)"
              defaultValue={lead.nextAction ?? ''}
              onBlur={commitText('nextAction')}
              className={inputClass}
            />
            <input
              key={`outcome-${lead.id}-${lead.outcome ?? ''}`}
              type="text"
              placeholder="Response / outcome"
              defaultValue={lead.outcome ?? ''}
              onBlur={commitText('outcome')}
              className={inputClass}
            />
            {isCustomer ? (
              <p className="text-xs text-slate-400">This lead is already a customer.</p>
            ) : (
              <button
                type="button"
                disabled={converting}
                onClick={async () => {
                  setConverting(true)
                  await onConvert()
                  setConverting(false)
                }}
                className="w-full rounded-lg border border-emerald-600 px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-60 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
              >
                {converting ? 'Converting...' : 'Won: make this a customer'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// Filter value for leads from the website form or the prospect finder.
const NOBODY = '__nobody__'

export default function Leads() {
  const { data, loading, error: loadError, refresh, update, remove } = useLeads()
  const customers = useCustomers()
  const members = useTeamMembers()
  const team = useMemo(() => members.map((m) => m.name), [members])
  const memberNames = useMemo(() => new Map(members.map((m) => [m.id, m.name])), [members])
  const me = useMe()
  const { isAdmin } = me
  const money = useMoney()
  const isBackendConfigured = useBackendConfigured()
  const crmPath = useCrmPath()
  // Local copy so a change shows immediately, before the save completes.
  const [leads, setLeads] = useState<Lead[]>(data)
  const [status, setStatus] = useState<LeadStatus | 'All'>('All')
  const [query, setQuery] = useState('')
  const [niche, setNiche] = useState('')
  const [city, setCity] = useState('')
  const [addedBy, setAddedBy] = useState('')
  const [priority, setPriority] = useState<LeadPriority | 'All'>('All')
  const [sort, setSort] = useState<Sort>('score')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<Lead | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  // All leads, the ones nobody has emailed yet, or the follow-up queue.
  const [view, setView] = useState<View>('all')
  // Cards on phones, a table from tablet width up (Tailwind's md).
  // The table needs about 900px beside the sidebar; narrower screens get the cards.
  const wide = useMediaQuery('(min-width: 1280px)')

  useEffect(() => setLeads(data), [data])

  const niches = useMemo(() => [...new Set(leads.map((l) => l.niche).filter((n): n is string => Boolean(n)))].sort(), [leads])
  const adders = useMemo(() => [...new Set(leads.map((l) => l.addedByName).filter((n): n is string => Boolean(n)))].sort(), [leads])
  const cities = useMemo(() => [...new Set(leads.map((l) => l.city).filter((c): c is string => Boolean(c)))].sort(), [leads])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return leads
      .filter((l) => {
        const state = outreachState(l)
        const matchesView =
          view === 'all' ||
          (view === 'to-email' && state.kind === 'to-email') ||
          (view === 'follow-up' && (state.kind === 'follow-up' || state.kind === 'waiting'))
        const matchesStatus = view !== 'all' || status === 'All' || l.status === status
        const matchesQuery =
          q === '' ||
          l.name.toLowerCase().includes(q) ||
          l.company.toLowerCase().includes(q) ||
          (l.website ?? '').toLowerCase().includes(q)
        const matchesPriority = priority === 'All' || l.priority === priority
        return (
          matchesView &&
          matchesStatus &&
          matchesQuery &&
          matchesPriority &&
          (!niche || l.niche === niche) && (!city || l.city === city) &&
          (!addedBy || (addedBy === NOBODY ? !l.addedByName : l.addedByName === addedBy))
        )
      })
      .sort((a, b) =>
        sort === 'score' && (a.prospectScore ?? -1) !== (b.prospectScore ?? -1)
          ? (b.prospectScore ?? -1) - (a.prospectScore ?? -1)
          : b.createdAt.localeCompare(a.createdAt),
      )
  }, [leads, view, status, query, niche, city, addedBy, priority, sort])

  const patchLead = (id: string, patch: Partial<Omit<Lead, 'id'>>) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)))
    setError(null)
    update(id, patch).catch((e: unknown) => {
      setError(errorMessage(e))
      setLeads(data) // put back what is actually saved
    })
  }

  const outreach = useLeadOutreach(me, refresh, patchLead, memberNames)

  const toggle = (lead: Lead) => {
    const opening = expanded !== lead.id
    setExpanded(opening ? lead.id : null)
    if (opening) void outreach.markSeen(lead.id)
  }

  const convert = async (lead: Lead) => {
    setError(null)
    try {
      if (isBackendConfigured) {
        await convertLead(lead.id)
        await Promise.all([refresh(), customers.refresh()])
      } else {
        await customers.add({
          name: lead.name,
          company: lead.company,
          email: lead.email,
          phone: lead.phone,
          plan: 'Starter',
          mrr: 0,
          since: today(),
          health: 'Good',
          avatarColor: '#2563eb',
          leadId: lead.id,
        })
        await update(lead.id, { status: 'Won' })
      }
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  const activeFilters = [niche, city, addedBy, priority !== 'All' ? priority : ''].filter(Boolean).length
  const statusCount = (s: LeadStatus | 'All') => (s === 'All' ? leads.length : leads.filter((l) => l.status === s).length)
  const detailFor = (lead: Lead) => (
    <LeadDetail
      lead={lead}
      team={team}
      isCustomer={customers.data.some((c) => c.leadId === lead.id)}
      outreach={{
        available: outreach.available,
        emails: outreach.emailsFor(lead.id),
        views: outreach.viewsFor(lead.id),
        meId: me.id,
        canUndo: isAdmin || outreach.emailsFor(lead.id)[0]?.sentBy === me.id,
        onEmailed: () => outreach.markEmailed(lead),
        onUndo: () => outreach.undoEmail(lead),
        onReplied: (replied) => outreach.markReplied(lead, replied),
      }}
      onPatch={(patch) => patchLead(lead.id, patch)}
      onEdit={() => setEditing(lead)}
      onConvert={() => convert(lead)}
    />
  )
  const emptyText = loading
    ? 'Loading...'
    : loadError
      ? 'Leads could not be loaded.'
      : leads.length === 0
        ? 'No leads yet. Add your first one.'
        : 'No leads match your filters.'

  const toEmailCount = leads.filter((l) => outreachState(l).kind === 'to-email').length
  const followUpCount = leads.filter((l) => outreachState(l).kind === 'follow-up').length
  // Most overdue first; leads emailed in the last few days wait at the end.
  const followUpGroups = [
    ...FOLLOW_UP_STAGES.map((stage, i) => ({
      key: `stage-${i}`,
      title: i === FOLLOW_UP_STAGES.length - 1 ? `No reply for ${stage.label} or more` : `No reply for ${stage.label}`,
      tone: i >= 2 ? 'bg-rose-500' : 'bg-amber-500',
      empty: 'Nobody here.',
      rows: filtered.filter((l) => {
        const state = outreachState(l)
        return state.kind === 'follow-up' && state.stage === i
      }),
    })).reverse(),
    {
      key: 'waiting',
      title: `Waiting for a reply (emailed under ${FOLLOW_UP_STAGES[0].label} ago)`,
      tone: 'bg-slate-300 dark:bg-slate-600',
      empty: 'Nobody here.',
      rows: filtered.filter((l) => outreachState(l).kind === 'waiting'),
    },
  ]

  // One list of leads: cards on phones, a table from tablet width up.
  const list = (rows: Lead[], empty: string) => (
    <>
      {/* Phones: one card per lead. Tap to open the details in place. */}
      {!wide && (
      <ul className="space-y-3">
        {rows.map((lead) => {
          const open = expanded === lead.id
          return (
            <li key={lead.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => toggle(lead)}
                aria-expanded={open}
                className="block w-full p-4 text-left active:bg-slate-50 dark:active:bg-slate-800/50"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium leading-snug text-slate-900 dark:text-slate-100">{lead.company || lead.name}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {[lead.name !== lead.company ? lead.name : '', lead.city].filter(Boolean).join(' · ') || lead.email}
                    </p>
                  </div>
                  <ScorePill score={lead.prospectScore} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <Badge>{lead.status}</Badge>
                  {lead.priority && <Badge>{lead.priority}</Badge>}
                  <span className="text-xs text-slate-400">{lead.source}</span>
                  {lead.createdAt && (
                    <time dateTime={lead.createdAt} title={addedWhen(lead.createdAt)?.full} className="ml-auto whitespace-nowrap text-xs text-slate-400">
                      Added {addedWhen(lead.createdAt)?.short}
                    </time>
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <OutreachLine lead={lead} />
                  <SeenBy views={outreach.viewsFor(lead.id)} />
                  <span className="ml-auto flex items-center gap-1 text-sm font-medium tabular-nums text-slate-700 dark:text-slate-300">
                    {lead.value > 0 && money(lead.value)}
                    <ChevronDown size={16} className={`text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
                  </span>
                </div>
              </button>
              {open && <div className="border-t border-slate-100 dark:border-slate-800">{detailFor(lead)}</div>}
            </li>
          )
        })}
        {rows.length === 0 && <li className="py-10 text-center text-sm text-slate-400">{empty}</li>}
      </ul>
      )}

      {wide && (
      <Card className="!p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                <th className="w-9 py-3 pl-4" />
                <th className="px-3 py-3 font-medium">Business</th>
                <th className="px-3 py-3 font-medium">Contact</th>
                <th className="px-3 py-3 font-medium">Score</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 font-medium">Outreach</th>
                <th className="px-3 py-3 font-medium">Owner</th>
                <th className="py-3 pl-3 pr-4 font-medium">Added</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((lead) => {
                const open = expanded === lead.id
                const addedByOther = lead.addedByName && lead.addedByName !== lead.owner
                const added = addedWhen(lead.createdAt)
                return (
                  <Fragment key={lead.id}>
                    <tr
                      onClick={() => toggle(lead)}
                      className={`cursor-pointer align-top transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 ${open ? 'bg-slate-50/80 dark:bg-slate-800/40' : ''}`}
                    >
                      <td className="py-4 pl-4 text-slate-400">
                        <ChevronRight size={15} className={`mt-0.5 transition-transform duration-200 ${open ? 'rotate-90' : ''}`} />
                      </td>
                      <td className="min-w-[11rem] px-3 py-4">
                        <p className="font-medium text-slate-900 dark:text-slate-100">{lead.company || lead.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {[lead.name !== lead.company ? lead.name : '', lead.city].filter(Boolean).join(' · ')}
                        </p>
                      </td>
                      <td className="px-3 py-4 text-slate-600 dark:text-slate-400">
                        {/* Fixed width with truncation: long emails or several phone numbers
                            must never push the other columns off the card. */}
                        <p className="w-[13rem] truncate" title={lead.email}>
                          {lead.email || <span className="text-slate-300 dark:text-slate-600">No email</span>}
                        </p>
                        <PhoneLine phone={lead.phone} />
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex flex-col items-start gap-1.5">
                          <ScorePill score={lead.prospectScore} />
                          {lead.priority && <span className="text-xs text-slate-500 dark:text-slate-400">{lead.priority} priority</span>}
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex flex-col items-start gap-1.5">
                          <Badge>{lead.status}</Badge>
                          <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">{lead.source}</span>
                          {lead.value > 0 && (
                            <span className="whitespace-nowrap text-xs font-medium tabular-nums text-slate-700 dark:text-slate-300">{money(lead.value)}</span>
                          )}
                        </div>
                      </td>
                      <td className="min-w-[9rem] px-3 py-4">
                        <div className="flex flex-col items-start gap-1.5">
                          <OutreachLine lead={lead} />
                          <SeenBy views={outreach.viewsFor(lead.id)} />
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        <p className="max-w-[9rem] truncate text-slate-700 dark:text-slate-300" title={lead.owner}>
                          {lead.owner ? shortName(lead.owner) : <span className="text-slate-400">Unassigned</span>}
                        </p>
                        {addedByOther && (
                          <p className="mt-0.5 max-w-[9rem] truncate text-xs text-slate-400" title={lead.addedByName}>
                            Added by {shortName(lead.addedByName!)}
                          </p>
                        )}
                      </td>
                      <td className="py-4 pl-3 pr-4">
                        {added && (
                          <time dateTime={lead.createdAt} title={added.full} className="block whitespace-nowrap">
                            <span className="text-slate-700 dark:text-slate-300">{added.date}</span>
                            {added.ago && <span className="mt-0.5 block text-xs text-slate-400">{added.ago}</span>}
                          </time>
                        )}
                      </td>
                    </tr>
                    {open && (
                      <tr>
                        <td colSpan={8} className="p-0">
                          {detailFor(lead)}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    {empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      )}

    </>
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex gap-2 lg:w-full lg:max-w-sm">
          <input
            type="search"
            placeholder="Search leads"
            aria-label="Search leads"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`${inputClass} min-w-0 flex-1`}
          />
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium lg:hidden ${
              filtersOpen || activeFilters
                ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-500/40 dark:bg-blue-500/10 dark:text-blue-300'
                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <SlidersHorizontal size={15} />
            Filters{activeFilters > 0 && ` (${activeFilters})`}
          </button>
        </div>
        <div className={`${filtersOpen ? 'grid' : 'hidden'} grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-center lg:justify-end`}>
          {niches.length > 0 && (
            <select value={niche} onChange={(e) => setNiche(e.target.value)} className={`${inputClass} lg:!w-auto`} aria-label="Industry">
              <option value="">All industries</option>
              {niches.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          )}
          {cities.length > 0 && (
            <select value={city} onChange={(e) => setCity(e.target.value)} className={`${inputClass} lg:!w-auto`} aria-label="Location">
              <option value="">All locations</option>
              {cities.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
          {adders.length > 0 && (
            <select value={addedBy} onChange={(e) => setAddedBy(e.target.value)} className={`${inputClass} lg:!w-auto`} aria-label="Added by">
              <option value="">Added by anyone</option>
              {adders.map((n) => (
                <option key={n} value={n}>
                  {shortName(n)}
                </option>
              ))}
              <option value={NOBODY}>Not added by the team</option>
            </select>
          )}
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as LeadPriority | 'All')}
            className={`${inputClass} lg:!w-auto`}
            aria-label="Priority"
          >
            {priorities.map((p) => (
              <option key={p} value={p}>
                {p === 'All' ? 'All priorities' : `${p} priority`}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={`${inputClass} lg:!w-auto`} aria-label="Sort">
            <option value="score">Best score first</option>
            <option value="newest">Newest first</option>
          </select>
          <Link
            to={crmPath('/leads/new')}
            className="hidden shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-500 active:scale-[0.97] lg:inline-flex"
          >
            <UserPlus size={15} />
            Add Lead
          </Link>
        </div>
      </div>

      <div role="tablist" aria-label="Leads view" className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/70 sm:w-fit">
        {(
          [
            ['all', 'All leads', leads.length],
            ['to-email', 'To email', toEmailCount],
            ['follow-up', 'Follow-ups due', followUpCount],
          ] as const
        ).map(([key, label, count]) => (
          <button
            key={key}
            role="tab"
            aria-selected={view === key}
            onClick={() => setView(key)}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:flex-none sm:text-sm ${
              view === key
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {label}
            <span
              className={`rounded-full px-1.5 text-[11px] tabular-nums ${
                key === 'follow-up' && count > 0 ? 'bg-amber-500 text-white' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
              }`}
            >
              {count}
            </span>
          </button>
        ))}
      </div>

      <div className={`scroll-row -mx-4 gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0 ${view === 'all' ? 'flex' : 'hidden'}`}>
        {statuses.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            aria-pressed={status === s}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              status === s
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {s}
            <span className={`tabular-nums ${status === s ? 'text-blue-100' : 'text-slate-400'}`}>{statusCount(s)}</span>
          </button>
        ))}
      </div>

      <ErrorNote>{loadError || error}</ErrorNote>

      {view === 'follow-up' ? (
        <div className="space-y-6">
          {followUpGroups.every((group) => group.rows.length === 0) && (
            <p className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-400 dark:border-slate-700">
              {loading ? 'Loading...' : 'No follow-ups waiting. Leads appear here once they are marked as emailed.'}
            </p>
          )}
          {followUpGroups.filter((group) => group.rows.length > 0).map((group) => (
            <section key={group.key} aria-labelledby={`fu-${group.key}`}>
              <h2 id={`fu-${group.key}`} className="mb-2 flex items-baseline gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <span aria-hidden className={`h-2 w-2 self-center rounded-full ${group.tone}`} />
                {group.title}
                <span className="font-normal tabular-nums text-slate-400">{group.rows.length}</span>
              </h2>
              {list(group.rows, group.empty)}
            </section>
          ))}
        </div>
      ) : (
        list(filtered, emptyText)
      )}

      {editing && (
        <LeadDialog
          lead={editing}
          existing={leads}
          // A new score also sets the priority; otherwise priority stays as set on this page.
          onSave={(draft, priority) =>
            update(editing.id, { ...draft, ...(priority && draft.prospectScore !== editing.prospectScore ? { priority } : {}) })
          }
          onDelete={isAdmin ? () => remove(editing.id) : undefined}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
