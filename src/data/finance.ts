import type { FinanceEntry } from './types'

// Sample expenses and income for the public demo, dated around today.
const day = (offset: number) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toLocaleDateString('en-CA')
}

export const financeEntries: FinanceEntry[] = [
  { id: 'F-1', kind: 'income', entryDate: day(-200), amount: 5000, currency: 'USD', category: 'Opening balance', description: 'Starting cash', recordedByName: 'Jordan Lee' },
  { id: 'F-2', kind: 'expense', entryDate: day(-3), amount: 46.95, currency: 'USD', category: 'Software & AI tools', description: 'AI subscriptions', method: 'Card', recordedByName: 'Jordan Lee' },
  { id: 'F-3', kind: 'expense', entryDate: day(-5), amount: 600, currency: 'USD', category: 'Contractors', description: 'Video editor', method: 'Wise', recordedByName: 'Jordan Lee' },
  { id: 'F-4', kind: 'expense', entryDate: day(-8), amount: 350, currency: 'USD', category: 'Advertising', description: 'Meta ads', method: 'Card', recordedByName: 'Jordan Lee' },
  { id: 'F-5', kind: 'expense', entryDate: day(-12), amount: 25, currency: 'USD', category: 'Hosting & domains', description: 'Domain and hosting', method: 'Card', recordedByName: 'Jordan Lee' },
  { id: 'F-6', kind: 'expense', entryDate: day(-38), amount: 1200, currency: 'USD', category: 'Salaries', description: 'Team pay', method: 'Bank transfer', recordedByName: 'Jordan Lee' },
  { id: 'F-7', kind: 'expense', entryDate: day(-70), amount: 900, currency: 'USD', category: 'Salaries', description: 'Team pay', method: 'Bank transfer', recordedByName: 'Jordan Lee' },
  { id: 'F-8', kind: 'income', entryDate: day(-45), amount: 40, currency: 'USD', category: 'Refund', description: 'Software refund', recordedByName: 'Jordan Lee' },
]
