import { useCrmMode } from './crmMode'

/** Pesos in the real CRM; the public demo's sample companies are priced in dollars. */
export function useMoney() {
  const { demo } = useCrmMode()
  const symbol = demo ? '$' : '₱'
  return (value: number) => `${symbol}${Number(value).toLocaleString()}`
}

/** Today in the viewer's own timezone, as YYYY-MM-DD. */
export const today = () => new Date().toLocaleDateString('en-CA')

/** "2026-12-14" -> "Mon, Dec 14, 2026". Date-only values are local days, not UTC midnight. */
export function formatDate(value?: string) {
  if (!value) return 'No date'
  const date = new Date(value.length === 10 ? `${value}T00:00` : value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

export function formatDateTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}
