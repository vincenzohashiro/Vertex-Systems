import { useId, useState, type FormEvent } from 'react'
import { inquiryTopics } from '../../data/marketing'
import { supabase } from '../../lib/supabase'
import CtaButton from './CtaButton'

const inputClasses =
  'w-full rounded-[4px] border border-line bg-surface px-3.5 py-2.5 text-[0.9375rem] text-ink placeholder:text-slate-400 transition-colors focus:border-vblue focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-vblue/25'

const blank = { name: '', email: '', business: '', phone: '', message: '' }

// Messages raised on purpose by submit_inquiry() use this Postgres code; they
// are written for the visitor. Anything else is a technical failure.
const VISITOR_MESSAGE = 'P0001'

/** Sends an inquiry to the CRM, where it becomes a new lead (0005_website_inquiries.sql). */
export default function InquiryForm({ topic: initialTopic = '' }: { topic?: string }) {
  const id = useId()
  const [values, setValues] = useState(blank)
  const [topic, setTopic] = useState(inquiryTopics.includes(initialTopic) ? initialTopic : '')
  const [trap, setTrap] = useState('')
  const [status, setStatus] = useState<'editing' | 'sending' | 'sent'>('editing')
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    // Hidden from people, filled in by bots.
    if (trap) {
      setStatus('sent')
      return
    }
    setStatus('sending')
    setError('')
    let failure: { code?: string; message: string } | null = { message: 'not configured' }
    try {
      if (supabase) {
        const result = await supabase.rpc('submit_inquiry', {
          contact_name: values.name,
          contact_email: values.email,
          inquiry: values.message,
          business: values.business,
          contact_phone: values.phone,
          topic,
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
        <p className="mt-2 text-muted">Thank you, {values.name.trim()}. We’ll reply to {values.email.trim()} within 48 hours.</p>
      </div>
    )
  }

  const field = (name: keyof typeof blank, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`${id}-${name}`} className="mb-1.5 block text-sm font-semibold text-ink">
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

  return (
    <form onSubmit={submit} className="relative space-y-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {field('name', 'Name', { required: true, maxLength: 120, autoComplete: 'name' })}
        {field('email', 'Email', { required: true, type: 'email', maxLength: 200, autoComplete: 'email' })}
        {field('business', 'Company (optional)', { maxLength: 160, autoComplete: 'organization' })}
        {field('phone', 'Phone (optional)', { type: 'tel', maxLength: 40, autoComplete: 'tel' })}
      </div>
      <div>
        <label htmlFor={`${id}-topic`} className="mb-1.5 block text-sm font-semibold text-ink">
          What is it about?
        </label>
        <select id={`${id}-topic`} value={topic} onChange={(e) => setTopic(e.target.value)} className={inputClasses}>
          <option value="">I’m not sure yet</option>
          {inquiryTopics.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-message`} className="mb-1.5 block text-sm font-semibold text-ink">
          What do you want to build or improve?
        </label>
        <textarea
          id={`${id}-message`}
          required
          rows={5}
          maxLength={4000}
          value={values.message}
          onChange={(e) => setValues({ ...values, message: e.target.value })}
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
        {status === 'sending' ? 'Sending...' : 'Send inquiry'}
      </CtaButton>
    </form>
  )
}
