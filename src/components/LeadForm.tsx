import { AlertTriangle, ChevronDown, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { Lead } from '../data/types'
import { businessNeeds, industryGroups, OTHER, priorityForScore, researchSources, scoreBands, vertexServices } from '../data/leadOptions'
import { findDuplicates, type DuplicateMatch } from '../lib/duplicates'
import { errorMessage } from '../lib/errors'
import { useMe, useTeamMembers } from '../lib/team'

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
const labelClass = 'mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400'

const NO_LEADS: Lead[] = []

const knownIndustries = industryGroups.flatMap((group) => group.industries.map((industry) => industry.name))

/** The fields this form owns. Saving sends only these, so tracking fields set elsewhere are kept. */
export type LeadDraft = Pick<
  Lead,
  | 'company'
  | 'name'
  | 'email'
  | 'phone'
  | 'website'
  | 'city'
  | 'niche'
  | 'businessNeeds'
  | 'recommendedServices'
  | 'researchSources'
  | 'researchNotes'
  | 'prospectScore'
>

interface LeadFormProps {
  lead?: Lead
  submitLabel: string
  /** Throw to keep the form open and show the message. */
  onSave: (draft: LeadDraft, priority: Lead['priority'] | undefined) => Promise<void>
  onCancel?: () => void
  onDelete?: () => Promise<void>
  /** Leads to check for duplicates against. */
  existing?: Lead[]
  /** Refuse to save a lead that is already in the CRM (Add Lead). Editing only warns. */
  blockDuplicates?: boolean
}

/** Add Lead and Edit lead. Multiple-choice answers are dropdowns that take several picks. */
export default function LeadForm({ lead, submitLabel, onSave, onCancel, onDelete, existing = NO_LEADS, blockDuplicates = false }: LeadFormProps) {
  const id = useId()
  const [text, setText] = useState({
    company: lead ? lead.company || lead.name : '',
    name: lead && lead.name !== lead.company ? lead.name : '',
    email: lead?.email ?? '',
    phone: lead?.phone ?? '',
    website: lead?.website ?? '',
    city: lead?.city ?? '',
    researchNotes: lead?.researchNotes ?? '',
  })
  const savedIndustry = lead?.niche ?? ''
  const [industry, setIndustry] = useState(!savedIndustry || knownIndustries.includes(savedIndustry) ? savedIndustry : OTHER)
  const [otherIndustry, setOtherIndustry] = useState(knownIndustries.includes(savedIndustry) ? '' : savedIndustry)
  const [needs, setNeeds] = useState<string[]>(lead?.businessNeeds ?? [])
  const [otherNeeds, setOtherNeeds] = useState(() => (lead?.businessNeeds ?? []).filter((n) => !businessNeeds.includes(n)).join(', '))
  // Typed-in answers are saved as their own list items; "Other" stays ticked for them.
  const [services, setServices] = useState(() => withOther(lead?.recommendedServices, vertexServices))
  const [otherService, setOtherService] = useState(() => typedIn(lead?.recommendedServices, vertexServices))
  const [sources, setSources] = useState(() => withOther(lead?.researchSources, researchSources))
  const [otherSource, setOtherSource] = useState(() => typedIn(lead?.researchSources, researchSources))
  const [score, setScore] = useState(lead?.prospectScore === undefined ? '' : String(lead.prospectScore))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const duplicates = useMemo(
    () =>
      findDuplicates(
        { company: text.company, name: text.name, email: text.email, phone: text.phone, website: text.website, city: text.city },
        existing,
        lead?.id,
      ),
    [text.company, text.name, text.email, text.phone, text.website, text.city, existing, lead?.id],
  )

  const field = (name: keyof typeof text) => ({
    id: `${id}-${name}`,
    value: text[name],
    onChange: (e: { target: { value: string } }) => {
      setText((current) => ({ ...current, [name]: e.target.value }))
      setError('') // an old "already a lead" message would no longer be true
    },
    className: inputClass,
  })

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const t = Object.fromEntries(Object.entries(text).map(([key, value]) => [key, value.trim()])) as typeof text
    if (!t.company) return setError('Business name is required.')
    if (blockDuplicates && duplicates.same.length > 0) {
      return setError('This business is already a lead. Update the existing lead on the Leads page instead.')
    }
    const chosenIndustry = industry === OTHER ? otherIndustry.trim() : industry
    const extraNeeds = otherNeeds.split(',').map((n) => n.trim()).filter(Boolean)
    const allNeeds = [...new Set([...needs.filter((n) => businessNeeds.includes(n)), ...extraNeeds])]
    const scoreValue = score === '' ? undefined : Number(score)
    const list = (items: string[]) => (items.length > 0 ? items : undefined)
    void run(() =>
      onSave(
        {
          company: t.company,
          name: t.name || t.company,
          email: t.email,
          phone: t.phone,
          // People type "acme.ph"; the Leads page only links full addresses.
          website: t.website ? (/^https?:\/\//i.test(t.website) ? t.website : `https://${t.website}`) : undefined,
          city: t.city || undefined,
          niche: chosenIndustry || undefined,
          businessNeeds: list(allNeeds),
          recommendedServices: list(resolveOther(services, otherService)),
          researchSources: list(resolveOther(sources, otherSource)),
          researchNotes: t.researchNotes || undefined,
          prospectScore: scoreValue,
        },
        scoreValue === undefined ? undefined : priorityForScore(scoreValue),
      ),
    )
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-company`} className={labelClass}>
            Business name
          </label>
          <input {...field('company')} required maxLength={160} />
        </div>
        <div>
          <label htmlFor={`${id}-email`} className={labelClass}>
            Email
          </label>
          <input {...field('email')} type="email" maxLength={200} />
        </div>
        <div>
          <label htmlFor={`${id}-phone`} className={labelClass}>
            Contact number
          </label>
          <input {...field('phone')} type="tel" maxLength={40} />
        </div>
        <div>
          <label htmlFor={`${id}-website`} className={labelClass}>
            Website
          </label>
          <input {...field('website')} placeholder="https://" maxLength={300} />
        </div>
        <div>
          <label htmlFor={`${id}-city`} className={labelClass}>
            Location
          </label>
          <input {...field('city')} placeholder="City or area" maxLength={120} />
        </div>
        <div>
          <label htmlFor={`${id}-industry`} className={labelClass}>
            Industry
          </label>
          <select id={`${id}-industry`} value={industry} onChange={(e) => setIndustry(e.target.value)} className={inputClass}>
            <option value="">Choose an industry</option>
            {industryGroups.map((group) => (
              <optgroup key={group.sector} label={group.sector}>
                {group.industries.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </optgroup>
            ))}
            <option value={OTHER}>Other industry</option>
          </select>
          {industry === OTHER && (
            <input
              aria-label="Which industry?"
              placeholder="Which industry?"
              value={otherIndustry}
              onChange={(e) => setOtherIndustry(e.target.value)}
              maxLength={120}
              className={`${inputClass} mt-2`}
            />
          )}
        </div>
        <div>
          <label htmlFor={`${id}-name`} className={labelClass}>
            Contact person
          </label>
          <input {...field('name')} maxLength={120} />
        </div>
      </div>

      {duplicates.same.length > 0 && (
        <DuplicateNote tone="same" matches={duplicates.same} blocking={blockDuplicates} />
      )}
      {duplicates.similar.length > 0 && <DuplicateNote tone="similar" matches={duplicates.similar} blocking={false} />}

      <Choices label="Possible business needs" options={businessNeeds} chosen={needs} onChange={setNeeds}>
        <input
          aria-label="Other needs"
          placeholder="Other needs, separated by commas"
          value={otherNeeds}
          onChange={(e) => setOtherNeeds(e.target.value)}
          maxLength={400}
          className={`${inputClass} mt-2`}
        />
      </Choices>

      <Choices label="Recommended Vertex service" options={vertexServices} chosen={services} onChange={setServices}>
        {services.includes(OTHER) && (
          <input
            aria-label="Other service"
            placeholder="Which service? Separate several with commas"
            value={otherService}
            onChange={(e) => setOtherService(e.target.value)}
            maxLength={400}
            className={`${inputClass} mt-2`}
          />
        )}
      </Choices>

      <Choices label="Research sources" options={researchSources} chosen={sources} onChange={setSources}>
        {sources.includes(OTHER) && (
          <input
            aria-label="Other source"
            placeholder="Which source? Separate several with commas"
            value={otherSource}
            onChange={(e) => setOtherSource(e.target.value)}
            maxLength={400}
            className={`${inputClass} mt-2`}
          />
        )}
        <textarea
          aria-label="Links and notes"
          placeholder="Links and notes: what you found and where"
          rows={3}
          maxLength={4000}
          {...field('researchNotes')}
          id={undefined}
          className={`${inputClass} mt-2`}
        />
      </Choices>

      <div className="sm:max-w-xs">
        <label htmlFor={`${id}-score`} className={labelClass}>
          Lead score
        </label>
        <select id={`${id}-score`} value={score} onChange={(e) => setScore(e.target.value)} className={inputClass}>
          <option value="">Not scored yet</option>
          {scoreBands.map((band) => (
            <optgroup key={band.label} label={`${band.label}: ${band.priority} priority`}>
              {Array.from({ length: band.max - band.min + 1 }, (_, i) => band.max - i).map((value) => (
                <option key={value} value={value}>
                  {value} out of 15
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-400">Add up the points in the client guidelines. The score sets the priority.</p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-2">
        {onDelete && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (window.confirm("Delete this lead? It can't be undone.")) void run(onDelete)
            }}
            className="mr-auto rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:text-rose-400 dark:hover:bg-rose-500/10"
          >
            Delete
          </button>
        )}
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
        )}
        <button type="submit" disabled={busy} className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-500 active:scale-[0.98] disabled:opacity-60 sm:flex-none sm:py-2">
          {busy ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}

/** Existing leads that look like the one being typed in. */
function DuplicateNote({ tone, matches, blocking }: { tone: 'same' | 'similar'; matches: DuplicateMatch[]; blocking: boolean }) {
  const same = tone === 'same'
  return (
    <div
      role={same ? 'alert' : 'status'}
      className={`rounded-lg border px-3 py-2.5 text-sm ${
        same
          ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
          : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200'
      }`}
    >
      <p className="flex items-center gap-1.5 font-medium">
        <AlertTriangle size={15} aria-hidden className="shrink-0" />
        {same ? (blocking ? 'Already in the CRM. This lead cannot be added.' : 'Matches another lead') : 'Similar leads already in the CRM'}
      </p>
      <ul className="mt-1.5 space-y-1">
        {matches.slice(0, 3).map(({ lead, reasons }) => (
          <li key={lead.id}>
            <span className="font-semibold">{lead.company || lead.name}</span>
            <span className="opacity-80">
              {' '}
              · {lead.status} · added by {lead.addedByName || 'the website or finder'} · {reasons.join(', ')}
            </span>
          </li>
        ))}
      </ul>
      {matches.length > 3 && <p className="mt-1 opacity-80">and {matches.length - 3} more</p>}
      {same && blocking && <p className="mt-1.5 opacity-80">Find it on the Leads page and update it there.</p>}
    </div>
  )
}

/** Saved picks as ticked options: anything typed in shows as "Other". */
function withOther(saved: string[] | undefined, options: string[]) {
  const picks = (saved ?? []).filter((item) => options.includes(item))
  return (saved ?? []).some((item) => !options.includes(item)) && !picks.includes(OTHER) ? [...picks, OTHER] : picks
}

/** The typed-in answers among the saved picks, for the "Other" box. */
const typedIn = (saved: string[] | undefined, options: string[]) =>
  (saved ?? []).filter((item) => !options.includes(item)).join(', ')

/** Picks to save: "Other" is replaced by what was typed, if anything. */
function resolveOther(chosen: string[], typed: string) {
  const extra = typed.split(',').map((item) => item.trim()).filter(Boolean)
  const picks = chosen.filter((item) => item !== OTHER || extra.length === 0)
  return [...new Set([...picks, ...(chosen.includes(OTHER) ? extra : [])])]
}

/** A dropdown for picking any number of options. The closed button lists what was picked. */
function Choices({
  label,
  options,
  chosen,
  onChange,
  children,
}: {
  label: string
  options: string[]
  chosen: string[]
  onChange: (next: string[]) => void
  children?: ReactNode
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const picked = options.filter((option) => chosen.includes(option))

  // Close on a click elsewhere, or Escape (without also closing the Edit lead dialog).
  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      setOpen(false)
      box.current?.querySelector('button')?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [open])

  return (
    <div>
      <span id={`${id}-label`} className={labelClass}>
        {label}
      </span>
      <div ref={box} className="relative">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-labelledby={`${id}-label ${id}-value`}
          onClick={() => setOpen((v) => !v)}
          className={`${inputClass} flex items-center justify-between gap-2 text-left`}
        >
          <span id={`${id}-value`} className={`min-w-0 truncate ${picked.length ? '' : 'text-slate-400'}`}>
            {picked.length ? picked.join(', ') : 'Choose any that apply'}
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            {picked.length > 1 && (
              <span className="rounded-full bg-blue-50 px-1.5 text-xs font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                {picked.length}
              </span>
            )}
            <ChevronDown size={16} aria-hidden className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
          </span>
        </button>
        {open && (
          <ul
            id={`${id}-list`}
            aria-labelledby={`${id}-label`}
            className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
          >
            {options.map((option) => {
              const on = chosen.includes(option)
              return (
                <li key={option}>
                  <label className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800">
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => onChange(on ? chosen.filter((c) => c !== option) : [...chosen, option])}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 dark:border-slate-600 dark:bg-slate-800"
                    />
                    {option}
                  </label>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      {children}
    </div>
  )
}

/** Edit lead, as a modal. Mount it to open it; it closes itself after a save or delete. */
export function LeadDialog({
  lead,
  existing,
  onSave,
  onDelete,
  onClose,
}: {
  lead: Lead
  existing?: Lead[]
  onSave: (draft: LeadDraft & Pick<Lead, 'addedBy' | 'addedByName'>, priority: Lead['priority'] | undefined) => Promise<void>
  onDelete?: () => Promise<void>
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const { isAdmin } = useMe()
  const team = useTeamMembers()
  // Commission goes to whoever added the lead. Only an admin may correct it;
  // the database refuses the change from anyone else.
  const [addedBy, setAddedBy] = useState(lead.addedBy ?? '')
  const addedByOptions = [
    ...team,
    ...(lead.addedBy && !team.some((m) => m.id === lead.addedBy) ? [{ id: lead.addedBy, name: lead.addedByName || 'Former teammate' }] : []),
  ]
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label="Edit lead"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="mx-0 mb-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl border border-slate-200 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-left shadow-xl backdrop:bg-slate-950/50 sm:m-auto sm:w-[calc(100%-2rem)] sm:rounded-xl sm:p-6 dark:border-slate-800 dark:bg-slate-900 sm:max-w-3xl"
    >
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">Edit lead</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
          <X size={18} />
        </button>
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
        {isAdmin ? (
          <>
            <label htmlFor="lead-added-by">Added by</label>
            <select
              id="lead-added-by"
              value={addedBy}
              onChange={(e) => setAddedBy(e.target.value)}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="">Nobody (website or finder)</option>
              {addedByOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <span className="text-xs text-slate-400">Commission goes to this person.</span>
          </>
        ) : (
          <span>
            Added by{' '}
            <span className="font-semibold text-slate-900 dark:text-slate-100">{lead.addedByName || 'nobody (website or finder)'}</span>
          </span>
        )}
      </div>
      <LeadForm
        lead={lead}
        existing={existing}
        submitLabel="Save"
        onCancel={onClose}
        onSave={async (draft, priority) => {
          // Sent only when changed: an employee's save never touches it.
          const credit =
            addedBy !== (lead.addedBy ?? '')
              ? { addedBy: addedBy || undefined, addedByName: addedByOptions.find((m) => m.id === addedBy)?.name }
              : {}
          await onSave({ ...draft, ...credit }, priority)
          onClose()
        }}
        onDelete={
          onDelete &&
          (async () => {
            await onDelete()
            onClose()
          })
        }
      />
    </dialog>
  )
}
