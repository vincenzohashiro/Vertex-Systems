import { Check, ChevronDown, ChevronRight, Copy, ExternalLink, SlidersHorizontal, UserPlus } from 'lucide-react'
import { Fragment, useEffect, useMemo, useState, type FocusEvent } from 'react'
import { Link } from 'react-router-dom'
import { LeadDialog } from '../components/LeadForm'
import { convertLead, useBackendConfigured, useCustomers, useLeads } from '../lib/crmCollections'
import { useCrmPath } from '../lib/crmMode'
import { errorMessage } from '../lib/errors'
import { today, useMoney } from '../lib/format'
import { shortName, useMe, useTeamNames } from '../lib/team'
import { useMediaQuery } from '../lib/useMediaQuery'
import type { Lead, LeadPriority, LeadStatus } from '../data/types'
import { Badge, Card, ErrorNote } from '../components/ui'

const statuses: (LeadStatus | 'All')[] = ['All', 'New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost']
const leadStatuses: LeadStatus[] = ['New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost']
const priorities: (LeadPriority | 'All')[] = ['All', 'High', 'Medium', 'Low']
const leadPriorities: LeadPriority[] = ['Low', 'Medium', 'High']

type Sort = 'score' | 'newest'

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

interface LeadDetailProps {
  lead: Lead
  team: string[]
  isCustomer: boolean
  onPatch: (patch: Partial<Omit<Lead, 'id'>>) => void
  onEdit: () => void
  onConvert: () => Promise<void>
}

function LeadDetail({ lead, team, isCustomer, onPatch, onEdit, onConvert }: LeadDetailProps) {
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

        {(lead.addedByName || lead.niche || lead.businessNeeds || lead.recommendedServices || lead.researchSources || lead.researchNotes) && (
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Research</h3>
            <dl className="space-y-1.5 text-slate-600 dark:text-slate-300">
              {[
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
              <dd>{lead.phone ? <a href={`tel:${lead.phone}`} className="hover:underline">{lead.phone}</a> : <span className="text-slate-400">None listed</span>}</dd>
            </div>
          </dl>
        </div>

        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Tracking</h3>
          <div className="space-y-2">
            <div className="flex gap-2">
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
              <button
                type="button"
                onClick={() =>
                  onPatch({
                    status: lead.status === 'New' ? 'Contacted' : lead.status,
                    contactedAt: new Date().toISOString(),
                  })
                }
                className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-500"
              >
                Mark contacted
              </button>
            </div>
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
  const team = useTeamNames()
  const { isAdmin } = useMe()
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
  // Cards on phones, a table from tablet width up (Tailwind's md).
  const wide = useMediaQuery('(min-width: 768px)')

  useEffect(() => setLeads(data), [data])

  const niches = useMemo(() => [...new Set(leads.map((l) => l.niche).filter((n): n is string => Boolean(n)))].sort(), [leads])
  const adders = useMemo(() => [...new Set(leads.map((l) => l.addedByName).filter((n): n is string => Boolean(n)))].sort(), [leads])
  const cities = useMemo(() => [...new Set(leads.map((l) => l.city).filter((c): c is string => Boolean(c)))].sort(), [leads])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return leads
      .filter((l) => {
        const matchesStatus = status === 'All' || l.status === status
        const matchesQuery =
          q === '' ||
          l.name.toLowerCase().includes(q) ||
          l.company.toLowerCase().includes(q) ||
          (l.website ?? '').toLowerCase().includes(q)
        const matchesPriority = priority === 'All' || l.priority === priority
        return (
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
  }, [leads, status, query, niche, city, addedBy, priority, sort])

  const patchLead = (id: string, patch: Partial<Omit<Lead, 'id'>>) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)))
    setError(null)
    update(id, patch).catch((e: unknown) => {
      setError(errorMessage(e))
      setLeads(data) // put back what is actually saved
    })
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
  const dash = <span className="text-slate-300 dark:text-slate-600">-</span>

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

      <div className="scroll-row -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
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

      {/* Phones: one card per lead. Tap to open the details in place. */}
      {!wide && (
      <ul className="space-y-3">
        {filtered.map((lead) => {
          const open = expanded === lead.id
          return (
            <li key={lead.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setExpanded(open ? null : lead.id)}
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
        {filtered.length === 0 && <li className="py-10 text-center text-sm text-slate-400">{emptyText}</li>}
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
                <th className="px-3 py-3 text-right font-medium">Value</th>
                <th className="py-3 pl-3 pr-4 font-medium">Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((lead) => {
                const open = expanded === lead.id
                const addedByOther = lead.addedByName && lead.addedByName !== lead.owner
                return (
                  <Fragment key={lead.id}>
                    <tr
                      onClick={() => setExpanded(open ? null : lead.id)}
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
                      <td className="max-w-[13rem] px-3 py-4 text-slate-600 dark:text-slate-400">
                        <p className="truncate" title={lead.email}>
                          {lead.email || <span className="text-slate-300 dark:text-slate-600">No email</span>}
                        </p>
                        <p className="mt-0.5 whitespace-nowrap text-xs text-slate-400">{lead.phone}</p>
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
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-right tabular-nums text-slate-700 dark:text-slate-300">
                        {lead.value > 0 ? money(lead.value) : dash}
                      </td>
                      <td className="py-4 pl-3 pr-4">
                        <p className="whitespace-nowrap text-slate-700 dark:text-slate-300" title={lead.owner}>
                          {lead.owner ? shortName(lead.owner) : <span className="text-slate-400">Unassigned</span>}
                        </p>
                        {addedByOther && (
                          <p className="mt-0.5 whitespace-nowrap text-xs text-slate-400" title={lead.addedByName}>
                            Added by {shortName(lead.addedByName!)}
                          </p>
                        )}
                      </td>
                    </tr>
                    {open && (
                      <tr>
                        <td colSpan={7} className="p-0">
                          {detailFor(lead)}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    {emptyText}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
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
