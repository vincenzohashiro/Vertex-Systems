import type { Currency } from '../data/types'
import { useCrmMode } from './crmMode'

export type { Currency }

export const currencies: { value: Currency; label: string; symbol: string }[] = [
  { value: 'PHP', label: 'Philippine peso (₱)', symbol: '₱' },
  { value: 'USD', label: 'US dollar ($)', symbol: '$' },
  { value: 'EUR', label: 'Euro (€)', symbol: '€' },
]

const symbols = Object.fromEntries(currencies.map((c) => [c.value, c.symbol])) as Record<Currency, string>

export const formatMoney = (value: number, currency: Currency) => `${symbols[currency]}${Number(value).toLocaleString()}`

/** Pesos in the real CRM; the public demo's sample companies are priced in dollars. */
export function useDefaultCurrency(): Currency {
  return useCrmMode().demo ? 'USD' : 'PHP'
}

/** Formats an amount in the given currency, or the CRM's default one. */
export function useMoney() {
  const fallback = useDefaultCurrency()
  return (value: number, currency?: Currency) => formatMoney(value, currency ?? fallback)
}

/**
 * Totals per currency, largest first: "₱45,000 + $1,200". The CRM has no
 * exchange rates, so amounts in different currencies are never added together.
 */
export function useMoneyTotal() {
  const fallback = useDefaultCurrency()
  return (items: { amount: number; currency?: Currency }[]) => {
    const totals = new Map<Currency, number>()
    for (const item of items) {
      const currency = item.currency ?? fallback
      totals.set(currency, (totals.get(currency) ?? 0) + item.amount)
    }
    if (totals.size === 0) return formatMoney(0, fallback)
    return [...totals]
      .filter(([, amount]) => amount !== 0 || totals.size === 1)
      .sort((a, b) => (a[0] === fallback ? -1 : b[0] === fallback ? 1 : b[1] - a[1]))
      .map(([currency, amount]) => formatMoney(amount, currency))
      .join(' + ')
  }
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
