import type { Invoice, Payment } from './types'

// Sample invoices for the public demo, dated around today so the dashboard
// shows money collected this month, a part payment and an overdue invoice.
const day = (offset: number) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toLocaleDateString('en-CA')
}

export const invoices: Invoice[] = [
  { id: 'I-1', customerId: 'C-2001', number: 'INV-0101', amount: 1200, currency: 'USD', issuedOn: day(-20), dueOn: day(-5) },
  { id: 'I-2', customerId: 'C-2002', number: 'INV-0102', amount: 4800, currency: 'EUR', issuedOn: day(-18), dueOn: day(-3) },
  { id: 'I-3', customerId: 'C-2003', number: 'INV-0103', amount: 300, currency: 'USD', issuedOn: day(-40), dueOn: day(-25) },
  { id: 'I-4', customerId: 'C-2004', number: 'INV-0104', amount: 1500, currency: 'USD', issuedOn: day(-6), dueOn: day(9) },
  { id: 'I-5', customerId: 'C-2005', number: 'INV-0105', amount: 6200, currency: 'EUR', issuedOn: day(-12), dueOn: day(3) },
  { id: 'I-6', customerId: 'C-2007', number: 'INV-0106', amount: 1350, currency: 'USD', issuedOn: day(-30), dueOn: day(-15) },
]

export const payments: Payment[] = [
  { id: 'P-1', invoiceId: 'I-1', amount: 1200, paidOn: day(-4), method: 'Bank transfer', recordedByName: 'Jordan Lee' },
  { id: 'P-2', invoiceId: 'I-2', amount: 2400, paidOn: day(-2), method: 'Bank transfer', recordedByName: 'Jordan Lee' },
  { id: 'P-3', invoiceId: 'I-5', amount: 6200, paidOn: day(-1), method: 'Card', recordedByName: 'Jordan Lee' },
  { id: 'P-4', invoiceId: 'I-6', amount: 500, paidOn: day(-10), method: 'PayPal', recordedByName: 'Jordan Lee' },
]
