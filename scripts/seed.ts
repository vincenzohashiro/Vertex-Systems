// OPTIONAL: seed the mock CRM data (src/data/*.ts) into Supabase so a freshly
// connected project has something to look at. It's fake demo data, so skip
// this for a real CRM you'll use with clients.
//
//   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=... npm run seed
//
// The service-role key bypasses Row Level Security: never put it in .env.local
// with a VITE_ prefix, and never commit it.
import { createClient } from '@supabase/supabase-js'
import { activity } from '../src/data/activity.ts'
import { appointments } from '../src/data/appointments.ts'
import { customers } from '../src/data/customers.ts'
import { leads } from '../src/data/leads.ts'
import { notes } from '../src/data/notes.ts'
import { tasks } from '../src/data/tasks.ts'

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before running this script.')
  process.exit(1)
}

const supabase = createClient(url, key, { auth: { persistSession: false } })

// Same camelCase -> snake_case mapping as src/lib/crmCollections.ts.
const toRow = (doc: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(doc).map(([k, v]) => [k === 'with' ? 'with_name' : k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`), v]),
  )

async function seedTable(table: string, docs: object[]) {
  const { error } = await supabase.from(table).upsert(docs.map((d) => toRow(d as Record<string, unknown>)), { onConflict: 'id' })
  if (error) {
    console.error(`Failed seeding "${table}": ${error.message}`)
    process.exit(1)
  }
  console.log(`Seeded ${docs.length} row(s) into "${table}"`)
}

await seedTable('leads', leads)
await seedTable('customers', customers)
await seedTable('appointments', appointments)
await seedTable('tasks', tasks)
await seedTable('notes', notes)
await seedTable('activity', activity)

console.log('Done.')
