import { useEffect, useState } from 'react'
import type { Currency } from '../data/types'

/** Daily European Central Bank rates. Free, no key; listed in the CSP in vite.config.ts. */
export const RATES_URL = 'https://api.frankfurter.dev/v1/latest?base=PHP&symbols=USD,EUR'

export interface ExchangeRates {
  /** Pesos for one unit of each currency. */
  pesosPer: Record<Currency, number>
  /** The day the rates were published, YYYY-MM-DD. */
  date: string
}

const CACHE_KEY = 'vertex-crm-exchange-rates'
const MAX_AGE = 12 * 60 * 60 * 1000

let pending: Promise<ExchangeRates | null> | null = null

function cached(): ExchangeRates | null {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as { at: number; rates: ExchangeRates } | null
    return saved && Date.now() - saved.at < MAX_AGE ? saved.rates : null
  } catch {
    return null
  }
}

async function download(): Promise<ExchangeRates | null> {
  try {
    const response = await fetch(RATES_URL)
    if (!response.ok) return null
    const body = (await response.json()) as { date?: string; rates?: Partial<Record<Currency, number>> }
    const usd = body.rates?.USD
    const eur = body.rates?.EUR
    // Anything odd and the CRM shows each currency separately instead.
    if (!(usd && usd > 0 && eur && eur > 0) || typeof body.date !== 'string') return null
    const rates: ExchangeRates = { pesosPer: { PHP: 1, USD: 1 / usd, EUR: 1 / eur }, date: body.date }
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), rates }))
    return rates
  } catch {
    return null
  }
}

/** Today's rates, or null while loading or when they can't be fetched. */
export function useExchangeRates() {
  const [rates, setRates] = useState<ExchangeRates | null>(cached)
  useEffect(() => {
    if (rates) return
    let cancelled = false
    pending ??= download().finally(() => {
      pending = null
    })
    void pending.then((fresh) => {
      if (!cancelled && fresh) setRates(fresh)
    })
    return () => {
      cancelled = true
    }
  }, [rates])
  return rates
}
