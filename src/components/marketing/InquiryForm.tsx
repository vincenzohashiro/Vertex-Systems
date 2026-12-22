import { useId, useState, type FormEvent, type InputHTMLAttributes } from 'react'
import { budgetOptions, industryOptions, serviceOptions } from '../../data/divisions'
import { supabase } from '../../lib/supabase'
import CtaButton from './CtaButton'

const inputClasses =
  'w-full rounded-[4px] border border-line bg-surface px-3.5 py-2.5 text-[0.9375rem] text-ink placeholder:text-slate-400 transition-colors focus:border-vblue focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-vblue/25'

const labelClasses = 'mb-1.5 block text-sm font-semibold text-ink'

const blank = { name: '', business: '', email: '', phone: '', industry: '', budget: '', description: '' }
type Field = keyof typeof blank

// Messages raised on purpose by submit_inquiry() use this Postgres code; they
// are written for the visitor. Anything else is a technical failure.
const VISITOR_MESSAGE = 'P0001'

// submit_inquiry() keeps the topic to 80 characters, so services go in short.
const shortService = (s: string) => s.replace(/^Vertex /, '').replace(' — I Need Consultation', '')

/**
 * Sends an inquiry to the CRM, where it becomes a new High-priority lead
 * (0005_website_inquiries.sql). The function takes one message, so the
 * industry, budget and services are written at the top of it.
 */
export default function InquiryForm({ service = '' }: { service?: string }) {
  const id = useId()
  const [values, setValues] = useState(blank)
  const [services, setServices] = useState<string[]>(serviceOptions.includes(service) ? [service] : [])
  const [trap, setTrap] = useState('')
  const [status, setStatus] = useState<'editing' | 'sending' | 'sent'>('editing')
  const [error, setError] = useState('')

  const toggleService = (option: string) =>
    setServices((current) => (current.includes(option) ? current.filter((s) => s !== option) : [...current, option]))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    // Hidden from people, filled in by bots.
    if (trap) {
      setStatus('sent')
      return
    }
    if (services.length === 0) {
      setError('Choose at least one service, or “Not Sure — I Need Consultation”.')
      return
    }
    setStatus('sending')
    setError('')

    const details = [
      `Services: ${services.join(', ')}`,
      values.industry && `Industry: ${values.industry}`,
      values.budget && `Estimated budget: ${values.budget}`,
    ]
      .filter(Boolean)
      .join('\n')

    let failure: { code?: string; message: string } | null = { message: 'not configured' }
    try {
      if (supabase) {
        const result = await supabase.rpc('submit_inquiry', {
          contact_name: values.name,
          contact_email: values.email,
          inquiry: `${details}\n\n${values.description.trim()}`,
          business: values.business,
          contact_phone: values.phone,
          topic: services.map(shortService).join(', '),
        })
        failure = result.error
      }
    } catch {
      failure = { message: 'network' }
    }
    if (failure) {
      setError(
        failure.code === VISITOR_MESSAGE
          ? failure.message
          : 'Your inquiry was not sent because of a problem on our side. Nothing you typed is lost: please try again in a few minutes.',
      )
      setStatus('editing')
      return
    }
    setStatus('sent')
  }

  if (status === 'sent') {
    return (
      <div role="status" className="page-enter py-10">
        <p className="type-wide text-2xl font-[740] text-ink">Inquiry sent</p>
        <p className="mt-2 text-muted">
          Thank you, {values.name.trim()}. We’ll reply to {values.email.trim()} within 48 hours.
        </p>
      </div>
    )
  }

  const field = (name: Field, label: string, props: InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`${id}-${name}`} className={labelClasses}>
        {label}
      </label>
      <input
        id={`${id}-${name}`}
        value={values[name]}
        onChange={(e) => setValues({ ...values, [name]: e.target.value })}
        className={inputClasses}
        {...props}
      />
    </div>
  )

  const select = (name: Field, label: string, options: string[]) => (
    <div>
      <label htmlFor={`${id}-${name}`} className={labelClasses}>
        {label}
      </label>
      <select
        id={`${id}-${name}`}
        value={values[name]}
        onChange={(e) => setValues({ ...values, [name]: e.target.value })}
        className={inputClasses}
      >
        <option value="">Choose…</option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </div>
  )

  return (
    <form onSubmit={submit} className="relative space-y-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {field('name', 'Full Name', { required: true, maxLength: 120, autoComplete: 'name' })}
        {field('business', 'Business Name', { required: true, maxLength: 160, autoComplete: 'organization' })}
        {field('email', 'Business Email', { required: true, type: 'email', maxLength: 200, autoComplete: 'email' })}
        {field('phone', 'Contact Number', { type: 'tel', maxLength: 40, autoComplete: 'tel' })}
        {select('industry', 'Industry', industryOptions)}
        {select('budget', 'Estimated Budget', budgetOptions)}
      </div>

      <fieldset>
        <legend className={labelClasses}>Service Required</legend>
        <div className="flex flex-wrap gap-2">
          {serviceOptions.map((option) => {
            const on = services.includes(option)
            return (
              <label
                key={option}
                className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[4px] border px-3.5 py-2 text-[0.9375rem] font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-vblue/40 ${
                  on ? 'border-action bg-action text-white' : 'border-line bg-surface text-ink hover:border-vblue'
                }`}
              >
                <input type="checkbox" checked={on} onChange={() => toggleService(option)} className="sr-only" />
                <span
                  aria-hidden
                  className={`grid h-4 w-4 place-items-center rounded-[3px] border text-[11px] leading-none ${on ? 'border-white bg-white text-action' : 'border-line'}`}
                >
                  {on ? '✓' : ''}
                </span>
                {option}
              </label>
            )
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor={`${id}-description`} className={labelClasses}>
          Project Description
        </label>
        <textarea
          id={`${id}-description`}
          required
          rows={5}
          maxLength={3600}
          placeholder="What do you want to build, improve or hand over?"
          value={values.description}
          onChange={(e) => setValues({ ...values, description: e.target.value })}
          className={inputClasses}
        />
      </div>

      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Leave this empty
          <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
        </label>
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
      <CtaButton type="submit" disabled={status === 'sending'} className="w-full">
        {status === 'sending' ? 'Sending…' : 'Send Inquiry'}
      </CtaButton>
    </form>
  )
}
