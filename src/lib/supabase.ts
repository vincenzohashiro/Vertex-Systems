import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { REMEMBER_DAYS, rememberExpired, sessionStore, setRemember } from './sessionStore'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// PLACEHOLDER MODE: with no VITE_SUPABASE_* env vars (see .env.example) there
// is no client at all. The CRM data hooks and AuthContext check this and fall
// back to the local mock data in src/data/, so the demo works with zero setup.
export const isSupabaseConfigured = Boolean(url && anonKey)

/**
 * What Garden needs to send Vertex Cloud's employee status here (0010_vertex_cloud.sql):
 * this project's address and public key, which every visitor's browser already has, and Garden's own password.
 */
export const gardenConnection = (password: string) =>
  `VCRM1.${btoa(JSON.stringify({ u: url, k: anonKey, p: password })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`

/** Where the CRM keeps small auth notes between page loads (this browser only). */
export const authNotes = {
  /** Set when a password reset link signed this tab in, so no current password is asked for. */
  recovery: 'vertex-crm-recovery',
  /** A message for the sign-in or forgot-password page, such as an expired link. */
  notice: 'vertex-crm-auth-notice',
  /** Last time this browser was used in the CRM (see useIdleSignOut). */
  lastActive: 'vertex-crm-last-active',
}

export const FORGOT_PASSWORD_PATH = '/systems/crm/forgot-password'
export const RESET_PASSWORD_PATH = '/systems/crm/reset-password'

// A reset link that failed (expired, already used) comes back with an error in
// the address instead of a code. Turn it into a message before the router sees
// it, since "#error=..." would otherwise be read as a page address.
function takeLinkError() {
  const params = new URLSearchParams(window.location.search)
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const error = params.get('error_description') ?? hash.get('error_description')
  if (!error) return
  sessionStorage.setItem(
    authNotes.notice,
    /expired|invalid/i.test(error)
      ? 'That reset link has expired or was already used. Request a new one below.'
      : `The reset link didn't work: ${error}`,
  )
  window.history.replaceState(null, '', `${window.location.pathname}#${FORGOT_PASSWORD_PATH}`)
}

if (isSupabaseConfigured) takeLinkError()

// A "Keep me signed in" period that ran out while the browser was closed.
// Recording a choice of "not kept" makes the session store drop the old session.
if (isSupabaseConfigured && rememberExpired()) {
  sessionStorage.setItem(authNotes.notice, `Your ${REMEMBER_DAYS} days of staying signed in have ended. Sign in again.`)
  setRemember(false)
}

// Checked before the client below takes the code out of the address.
const arrivedWithResetCode = isSupabaseConfigured && new URLSearchParams(window.location.search).has('code')

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: {
        // PKCE: a reset link returns "?code=..." before the "#/" page address,
        // so it can't clash with HashRouter. The library swaps the code for a
        // session and removes it from the address bar. The code only works in
        // the browser that asked for the reset.
        flowType: 'pkce',
        detectSessionInUrl: true,
        // localStorage or this browser session only, per "Keep me signed in".
        storage: sessionStore,
      },
    })
  : null

// Registered here, at load, so the event can't fire before anything listens.
supabase?.auth.onAuthStateChange((event, session) => {
  if (event !== 'PASSWORD_RECOVERY' || !session) return
  sessionStorage.setItem(authNotes.recovery, session.user.id)
  localStorage.setItem(authNotes.lastActive, String(Date.now()))
  window.location.hash = `#${RESET_PASSWORD_PATH}`
})

// A code that couldn't be used (it was opened in another browser, or already
// used) signs nobody in. Say so instead of leaving them on the home page.
if (supabase && arrivedWithResetCode) {
  void supabase.auth.getSession().then(({ data }) => {
    if (data.session && sessionStorage.getItem(authNotes.recovery) === data.session.user.id) return
    sessionStorage.setItem(
      authNotes.notice,
      "That reset link didn't work. Open it in the same browser you requested it from, or request a new one below.",
    )
    // Also drops the unusable code from the address bar.
    window.history.replaceState(null, '', `${window.location.pathname}#${FORGOT_PASSWORD_PATH}`)
    // HashRouter listens for popstate; replaceState alone doesn't tell it.
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
}

/**
 * Checks a password without touching this tab's session. Signing in again on
 * the main client would replace a two-step-verified session with a
 * password-only one, and the CRM would ask for the code again mid-task.
 */
export async function passwordIsCorrect(email: string, password: string) {
  const check = createClient(url!, anonKey!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'vertex-crm-password-check' },
  })
  const { error } = await check.auth.signInWithPassword({ email, password })
  if (error) {
    if (/invalid login credentials/i.test(error.message)) return false
    throw error
  }
  // Ends only this throwaway session; the change that follows signs out the rest.
  await check.auth.signOut({ scope: 'local' })
  return true
}
