import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { LeadPriority } from '../data/types'
import { useBackendConfigured, leadsApi } from '../lib/crmCollections'
import { Card } from '../components/ui'
import { useCrmMode, useCrmPath } from '../lib/crmMode'

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'

// Manual lead intake: fill this in for a business worth reaching out to, and
// it shows up on the Leads page for the assistant working outreach.
export default function AddLead() {
  const navigate = useNavigate()
  const isBackendConfigured = useBackendConfigured()
  const { demo } = useCrmMode()
  const crmPath = useCrmPath()
  const notSavedMessage = demo
    ? 'This is the public demo, so new leads are not saved.'
    : 'Demo mode: connect Supabase (see .env.local) before leads can be saved.'
  const [businessName, setBusinessName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [location, setLocation] = useState('')
  const [score, setScore] = useState('')
  const [priority, setPriority] = useState<LeadPriority>('Medium')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!isBackendConfigured) {
      setError(notSavedMessage)
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const trimmedScore = score.trim()
      await leadsApi.add({
        name: businessName,
        company: businessName,
        email,
        phone,
        city: location,
        prospectScore: trimmedScore ? Number(trimmedScore) : undefined,
        priority,
        status: 'New',
        source: 'Manual Entry',
        value: 0,
        owner: '',
        createdAt: new Date().toISOString(),
      })
      navigate(crmPath('/leads'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the lead.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Found a business worth reaching out to? Add it here — it'll appear on the Leads page for outreach.
      </p>

      {!isBackendConfigured && (
        <p
          role="alert"
          className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
        >
          {notSavedMessage}
        </p>
      )}

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Business Name</label>
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Number</label>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City, country..."
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Lead Score (0-15)</label>
              <input
                type="number"
                min={0}
                max={15}
                value={score}
                onChange={(e) => setScore(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as LeadPriority)}
                className={inputClass}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white shadow-sm shadow-blue-600/20 transition-all duration-200 hover:bg-blue-500 hover:shadow-md hover:shadow-blue-600/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Adding...' : 'Add Lead'}
          </button>
        </form>
      </Card>
    </div>
  )
}
