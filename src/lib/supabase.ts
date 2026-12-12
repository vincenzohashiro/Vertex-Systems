import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// PLACEHOLDER MODE: with no VITE_SUPABASE_* env vars (see .env.example) there
// is no client at all. The CRM data hooks and AuthContext check this and fall
// back to the local mock data in src/data/, so the demo works with zero setup.
export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: {
        // The app uses HashRouter, so a "#access_token=..." fragment would be
        // misread as a route. Sign-in is email + password only, so there is
        // nothing to detect in the URL anyway.
        detectSessionInUrl: false,
      },
    })
  : null
