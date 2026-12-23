import type { Currency } from '../data/types'
import { useCrmMode } from './crmMode'
import { useExchangeRates } from './exchangeRates'

export type { Currency }

export const currencies: { value: Currency; label: string; symbol: string }[] = [
  { value: 'PHP', label: 'Philippine peso (₱)', symbol: '₱' },
  { value: 'USD', label: 'US dollar ($)', symbol: '$' },
  { value: 'EUR', label: 'Euro (€)', symbol: '€' },
]

const symbols = Object.fromEntries(currencies.map((c) => [c.value, c.symbol])) as Record<Currency, string>

/** "$1,200", or "$207.50" when there are cents (never "$207.5"). */
export const formatMoney = (value: number, currency: Currency) => {
  const n = Number(value)
  const cents = Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 }
  return `${symbols[currency]}${n.toLocaleString(undefined, cents)}`
}

/** Pesos in the real CRM; the public demo's sample companies are priced in dollars. */
export function useDefaultCurrency(): Currency {
  return useCrmMode().demo ? 'USD' : 'PHP'
}

/** Formats an amount in the given currency, or the CRM's default one. */
export function useMoney() {
  const fallback = useDefaultCurrency()
  return (value: number, currency?: Currency) => formatMoney(value, currency ?? fallback)
}

/** "2026-12-16" -> "Dec 16": the day exchange rates were published. */
export const rateDay = (date: string) =>
  new Date(`${date}T00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

/** Turns an amount into the CRM's main currency at today's rates; null until the rates load. */
export function useConvert() {
  const target = useDefaultCurrency()
  const rates = useExchangeRates()
  const convert = (amount: number, currency: Currency | undefined) =>
    rates ? (amount * rates.pesosPer[currency ?? target]) / rates.pesosPer[target] : null
  return { convert, target, rates }
}

/**
 * A total across currencies: converted into the CRM's main currency (pesos)
 * at today's rates, with the original amounts as the detail. Without rates,
 * the amounts per currency, never added together.
 */
export function useMoneyTotal() {
  const { convert, target, rates } = useConvert()
  return (items: { amount: number; currency?: Currency }[]) => {
    const totals = new Map<Currency, number>()
    for (const item of items) {
      const currency = item.currency ?? target
      totals.set(currency, (totals.get(currency) ?? 0) + item.amount)
    }
    const parts = [...totals]
      .filter(([, amount]) => amount !== 0)
      .sort((a, b) => (a[0] === target ? -1 : b[0] === target ? 1 : b[1] - a[1]))
      .map(([currency, amount]) => formatMoney(amount, currency))
    const mixed = [...totals.keys()].some((c) => c !== target)
    if (!mixed) return { value: formatMoney(totals.get(target) ?? 0, target), detail: undefined }
    if (!rates) return { value: parts.join(' + '), detail: 'Exchange rates unavailable, so not converted' }
    let sum = 0
    for (const [currency, amount] of totals) sum += convert(amount, currency) ?? 0
    return {
      value: `≈ ${formatMoney(Math.round(sum), target)}`,
      detail: `${parts.join(' + ')} at ${rateDay(rates.date)} rates`,
    }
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
