import type { Currency } from '../data/types'

/** What could be read from an invoice PDF. Anything not found is left out. */
export interface ParsedInvoice {
  number?: string
  issuedOn?: string
  dueOn?: string
  currency?: Currency
  total?: number
  billTo: { name?: string; email?: string; lines: string[] }
  items: { description: string; amount: number }[]
  /** A payment method the invoice asks for (Wise, GCash, PayPal...), to suggest when marking it paid. */
  method?: string
}

/** A piece of text on the page and where it sits (PDF points, y grows upward). */
export interface TextPiece {
  str: string
  x: number
  y: number
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']

/** "December 20, 2026", "Dec 20 2026", "2026-12-20" or "20/12/2026" -> "2026-12-20". */
export function toIsoDate(text: string): string | undefined {
  const iso = text.match(/(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`
  const named = text.match(/([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})/)
  if (named) {
    const month = MONTHS.findIndex((m) => m.startsWith(named[1].toLowerCase().slice(0, 3)))
    if (month >= 0) return `${named[3]}-${String(month + 1).padStart(2, '0')}-${named[2].padStart(2, '0')}`
  }
  const dayFirst = text.match(/(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})/)
  if (dayFirst) {
    const month = MONTHS.findIndex((m) => m.startsWith(dayFirst[2].toLowerCase().slice(0, 3)))
    if (month >= 0) return `${dayFirst[3]}-${String(month + 1).padStart(2, '0')}-${dayFirst[1].padStart(2, '0')}`
  }
  const slash = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (slash) return `${slash[3]}-${slash[2].padStart(2, '0')}-${slash[1].padStart(2, '0')}`
  return undefined
}

const money = (text: string) => Number(text.replace(/[^\d.]/g, ''))
const symbolCurrency: Record<string, Currency> = { '₱': 'PHP', $: 'USD', '€': 'EUR' }

/** Groups pieces into lines, top of the page first, each line left to right. */
function toLines(pieces: TextPiece[]) {
  const sorted = pieces.filter((p) => p.str.trim()).sort((a, b) => b.y - a.y || a.x - b.x)
  const lines: TextPiece[][] = []
  for (const piece of sorted) {
    const line = lines.find((l) => Math.abs(l[0].y - piece.y) < 3)
    if (line) line.push(piece)
    else lines.push([piece])
  }
  return lines.map((l) => l.sort((a, b) => a.x - b.x))
}

/**
 * Reads an invoice from the text on its pages. Made for the invoices Vertex
 * sends (INVOICE, Invoice no., BILL TO, TOTAL DUE), and tolerant of similar
 * layouts: whatever isn't found is simply left for the person to fill in.
 */
export function parseInvoiceText(pieces: TextPiece[]): ParsedInvoice {
  const lines = toLines(pieces)
  const text = lines.map((l) => l.map((p) => p.str.trim()).join(' ')).join('\n')
  const find = (re: RegExp) => text.match(re)?.[1]?.trim()

  const number = find(/Invoice\s*(?:no\.?|number|#)\s*:?\s*([A-Z0-9][A-Z0-9\-\/_.]{1,38})/i)
  const issuedOn = toIsoDate(find(/Invoice\s*date\s*:?\s*([^\n]+)/i) ?? find(/Date\s*(?:issued|of issue)\s*:?\s*([^\n]+)/i) ?? '')
  const dueOn = toIsoDate(find(/Due\s*(?:date|on)\s*:?\s*([^\n]+)/i) ?? '')

  // TOTAL DUE $308.45 USD  /  Amount due: ₱14,000.00  /  Total 4,800 EUR
  const totalMatch =
    text.match(/(?:TOTAL\s*DUE|AMOUNT\s*DUE|BALANCE\s*DUE)\s*:?\s*([₱$€])?\s*([\d,]+(?:\.\d{1,2})?)\s*(PHP|USD|EUR)?/i) ??
    text.match(/\bTOTAL\b\s*:?\s*([₱$€])?\s*([\d,]+(?:\.\d{1,2})?)\s*(PHP|USD|EUR)?/i)
  const total = totalMatch ? money(totalMatch[2]) : undefined
  const currency =
    (totalMatch?.[3]?.toUpperCase() as Currency | undefined) ??
    (find(/Currency\s*:?\s*(PHP|USD|EUR)/i)?.toUpperCase() as Currency | undefined) ??
    (totalMatch?.[1] ? symbolCurrency[totalMatch[1]] : undefined)

  // BILL TO sits in its own column: take the lines under its heading, from its
  // left edge rightwards, until the block ends.
  const billTo: ParsedInvoice['billTo'] = { lines: [] }
  const headingRow = lines.findIndex((l) => l.some((p) => /^bill(ed)?\s*to:?$/i.test(p.str.trim())))
  if (headingRow >= 0) {
    const heading = lines[headingRow].find((p) => /^bill(ed)?\s*to:?$/i.test(p.str.trim()))!
    // Everything left of the heading belongs to another column (FROM).
    const left = heading.x - 4
    for (const line of lines.slice(headingRow + 1, headingRow + 16)) {
      if (line[0].y < heading.y - 120 || billTo.lines.length >= 4) break
      // The line-items table starts: the address block is over.
      if (line.some((p) => /^(description|qty|rate|amount|due date:?)$/i.test(p.str.trim()))) break
      const part = line.filter((p) => p.x >= left).map((p) => p.str.trim()).join(' ').trim()
      // A line with nothing in this column belongs to the FROM block beside it.
      if (!part) continue
      if (/^(due|invoice|description|qty|item|payment|subtotal|total)\b/i.test(part)) break
      billTo.lines.push(part)
    }
    billTo.name = billTo.lines.find((l) => !/@/.test(l))
    billTo.email = billTo.lines.join(' ').match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/)?.[0]
  }

  // Line items: rows between the DESCRIPTION heading and Subtotal/Total that
  // end in an amount.
  const items: ParsedInvoice['items'] = []
  const start = lines.findIndex((l) => /^description$/i.test(l[0].str.trim()))
  if (start >= 0) {
    for (const line of lines.slice(start + 1)) {
      const first = line[0].str.trim()
      if (/^(subtotal|total|tax|amount due)/i.test(first)) break
      const last = line[line.length - 1].str.trim()
      if (line.length > 1 && /^[₱$€]?\s*[\d,]+(\.\d{1,2})?$/.test(last)) items.push({ description: first, amount: money(last) })
    }
  }

  const method = ['Wise', 'GCash', 'Maya', 'PayPal', 'Bank transfer'].find((m) => new RegExp(`\\b${m}\\b`, 'i').test(text))

  return { number, issuedOn, dueOn, currency, total, billTo, items, method }
}

/**
 * Opens a PDF in the browser and reads it. pdf.js is loaded only now, so the
 * CRM doesn't download it until someone actually imports an invoice. Nothing
 * leaves the computer.
 */
export async function readInvoicePdf(file: File): Promise<ParsedInvoice> {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  const doc = await task.promise
  try {
    const pieces: TextPiece[] = []
    // An invoice is a page or two; stop early on anything that is clearly not one.
    for (let n = 1; n <= Math.min(doc.numPages, 3); n++) {
      const page = await doc.getPage(n)
      const offset = (n - 1) * -10_000 // later pages sit below earlier ones
      for (const item of (await page.getTextContent()).items) {
        if ('str' in item && item.str) pieces.push({ str: item.str, x: item.transform[4], y: item.transform[5] + offset })
      }
    }
    return parseInvoiceText(pieces)
  } finally {
    void task.destroy()
  }
}
