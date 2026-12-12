import { Minus, Plus, ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import SystemStubPage from '../../components/marketing/SystemStubPage'
import { Card } from '../../components/ui'

interface Product {
  id: string
  name: string
  price: number
  stock: number
  lowAt: number
}

type PaymentMethod = 'Cash' | 'Card' | 'GCash / Maya'

const initialProducts: Product[] = [
  { id: 'iced-coffee', name: 'Iced coffee', price: 120, stock: 24, lowAt: 6 },
  { id: 'latte', name: 'Hot latte', price: 140, stock: 18, lowAt: 6 },
  { id: 'matcha', name: 'Matcha latte', price: 150, stock: 7, lowAt: 5 },
  { id: 'ensaymada', name: 'Ensaymada', price: 65, stock: 4, lowAt: 5 },
  { id: 'sandwich', name: 'Chicken sandwich', price: 180, stock: 9, lowAt: 4 },
  { id: 'water', name: 'Bottled water', price: 35, stock: 30, lowAt: 8 },
]

const paymentMethods: PaymentMethod[] = ['Cash', 'Card', 'GCash / Maya']

const peso = (amount: number) => `₱${amount.toLocaleString('en-PH')}`

interface Sale {
  id: number
  summary: string
  total: number
  method: PaymentMethod
}

export default function PosStub() {
  const [products, setProducts] = useState(initialProducts)
  const [cart, setCart] = useState<Record<string, number>>({})
  const [method, setMethod] = useState<PaymentMethod>('Cash')
  const [sales, setSales] = useState<Sale[]>([
    { id: 2, summary: '2× Iced coffee, 1× Ensaymada', total: 305, method: 'GCash / Maya' },
    { id: 1, summary: '1× Chicken sandwich, 1× Bottled water', total: 215, method: 'Cash' },
  ])
  const [notice, setNotice] = useState('')

  const byId = Object.fromEntries(products.map((p) => [p.id, p]))
  const lines = Object.entries(cart).filter(([, qty]) => qty > 0)
  const total = lines.reduce((sum, [id, qty]) => sum + byId[id].price * qty, 0)
  const todayTotal = sales.reduce((sum, s) => sum + s.total, 0)

  const change = (id: string, delta: number) => {
    setNotice('')
    setCart((prev) => {
      const next = Math.max(0, Math.min((prev[id] ?? 0) + delta, byId[id].stock))
      return { ...prev, [id]: next }
    })
  }

  const charge = () => {
    if (lines.length === 0) return
    setProducts((prev) => prev.map((p) => (cart[p.id] ? { ...p, stock: p.stock - cart[p.id] } : p)))
    const summary = lines.map(([id, qty]) => `${qty}× ${byId[id].name}`).join(', ')
    setSales((prev) => [{ id: Date.now(), summary, total, method }, ...prev].slice(0, 5))
    setNotice(`Paid ${peso(total)} by ${method}. Stock updated.`)
    setCart({})
  }

  return (
    <SystemStubPage
      title="POS System"
      tagline="A point-of-sale system staff can learn in minutes: take the order, take the payment, and the stock count updates itself."
      features={[
        'Order taking with large, touch-friendly buttons for staff',
        'Cash, card and e-wallet payments (GCash, Maya) in one checkout',
        'Inventory that updates with every sale, with low-stock alerts',
        'Daily sales totals and a record of every transaction',
        'Sales feed the CRM and reports, so the owner sees the whole business',
      ]}
    >
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        {/* Order taking */}
        <Card className="xl:col-span-3">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">New order</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {products.map((p) => {
              const soldOut = p.stock === 0
              const inCart = cart[p.id] ?? 0
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => change(p.id, 1)}
                  disabled={soldOut || inCart >= p.stock}
                  className={`flex min-h-20 flex-col justify-between rounded-lg border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                    inCart > 0
                      ? 'border-blue-500 bg-blue-50 dark:border-blue-400/50 dark:bg-blue-500/10'
                      : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                  }`}
                >
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{p.name}</span>
                  <span className="mt-2 flex items-baseline justify-between text-xs text-slate-500 dark:text-slate-400">
                    {peso(p.price)}
                    {inCart > 0 && <span className="font-semibold text-blue-700 dark:text-blue-300">×{inCart}</span>}
                    {soldOut && <span className="font-semibold text-rose-600 dark:text-rose-400">Sold out</span>}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            {lines.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-slate-400">
                <ShoppingCart size={15} /> Tap items to start an order.
              </p>
            ) : (
              <ul className="space-y-2">
                {lines.map(([id, qty]) => (
                  <li key={id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-slate-700 dark:text-slate-300">{byId[id].name}</span>
                    <span className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => change(id, -1)}
                        aria-label={`Remove one ${byId[id].name}`}
                        className="rounded-md border border-slate-200 p-1 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="w-5 text-center tabular-nums text-slate-800 dark:text-slate-200">{qty}</span>
                      <button
                        type="button"
                        onClick={() => change(id, 1)}
                        disabled={qty >= byId[id].stock}
                        aria-label={`Add one ${byId[id].name}`}
                        className="rounded-md border border-slate-200 p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        <Plus size={12} />
                      </button>
                      <span className="w-16 text-right tabular-nums text-slate-800 dark:text-slate-200">
                        {peso(byId[id].price * qty)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <fieldset className="mt-4">
              <legend className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">Payment</legend>
              <div className="grid grid-cols-3 gap-2">
                {paymentMethods.map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={method === m}
                    onClick={() => setMethod(m)}
                    className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                      method === m
                        ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400/50 dark:bg-blue-500/10 dark:text-blue-300'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </fieldset>

            <button
              type="button"
              onClick={charge}
              disabled={lines.length === 0}
              className="mt-4 h-12 w-full rounded-lg bg-blue-600 text-base font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
            >
              {lines.length === 0 ? 'Charge' : `Charge ${peso(total)}`}
            </button>
            <p aria-live="polite" className="mt-2 min-h-5 text-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {notice}
            </p>
          </div>
        </Card>

        <div className="flex flex-col gap-4 xl:col-span-2">
          {/* Inventory */}
          <Card>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Inventory</p>
            <ul className="mt-3 space-y-2.5">
              {products.map((p) => {
                const low = p.stock <= p.lowAt
                return (
                  <li key={p.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-slate-700 dark:text-slate-300">{p.name}</span>
                    <span
                      className={`tabular-nums ${
                        p.stock === 0
                          ? 'font-semibold text-rose-600 dark:text-rose-400'
                          : low
                            ? 'font-semibold text-amber-600 dark:text-amber-400'
                            : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {p.stock === 0 ? 'Out' : `${p.stock} left${low ? ', reorder' : ''}`}
                    </span>
                  </li>
                )
              })}
            </ul>
          </Card>

          {/* Sales */}
          <Card>
            <div className="flex items-baseline justify-between">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Today’s sales</p>
              <p className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">{peso(todayTotal)}</p>
            </div>
            <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              {sales.map((s) => (
                <li key={s.id} className="py-2.5">
                  <p className="text-sm text-slate-700 dark:text-slate-300">{s.summary}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {peso(s.total)} by {s.method}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </SystemStubPage>
  )
}
