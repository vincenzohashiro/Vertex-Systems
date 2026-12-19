/**
 * Where the browser keeps the CRM sign-in, for "Keep me signed in".
 *
 * Supabase keeps the session in browser storage, not in a cookie, so this
 * picks the storage:
 * - Kept signed in: localStorage, which survives closing the browser, for
 *   REMEMBER_DAYS (enforced in useIdleSignOut).
 * - Not kept: sessionStorage, which the browser clears when it closes. Each tab
 *   has its own, so open tabs pass the session to a new tab and keep each
 *   other's copy current over a BroadcastChannel. Without that, a refreshed
 *   token in one tab would leave another tab using a spent one.
 */

export const REMEMBER_DAYS = 30
const REMEMBER_KEY = 'vertex-crm-remember-until'
const ASK_TIMEOUT_MS = 250

/** The password-reset code check must survive opening the email link in a new tab. */
const alwaysLocal = (key: string) => key.endsWith('-code-verifier')

const rememberUntil = () => localStorage.getItem(REMEMBER_KEY)

export const isRemembered = () => Number(rememberUntil()) > Date.now()

/** True when a "Keep me signed in" period was chosen and has run out. */
export const rememberExpired = () => {
  const until = Number(rememberUntil())
  return until > 1 && until <= Date.now()
}

/** Call before signing in, so the new session is written to the right place. */
export function setRemember(remember: boolean) {
  // "0" (not null) records that a choice was made; see the move below.
  localStorage.setItem(REMEMBER_KEY, remember ? String(Date.now() + REMEMBER_DAYS * 86_400_000) : '0')
}

type Message =
  | { type: 'ask'; id: string; key: string }
  | { type: 'have'; id: string; key: string; value: string }
  | { type: 'set'; key: string; value: string }
  | { type: 'remove'; key: string }

const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('vertex-crm-session')
const tabOnly = (key: string) => !alwaysLocal(key) && !isRemembered()

channel?.addEventListener('message', (event: MessageEvent<Message>) => {
  const message = event.data
  if (!tabOnly(message.key)) return
  if (message.type === 'ask') {
    const value = sessionStorage.getItem(message.key)
    if (value !== null) channel.postMessage({ type: 'have', id: message.id, key: message.key, value } satisfies Message)
  } else if (message.type === 'set') {
    sessionStorage.setItem(message.key, message.value)
  } else if (message.type === 'remove') {
    sessionStorage.removeItem(message.key)
  }
})

/** Asks the other open tabs for their copy. Resolves null if none answers. */
function askOtherTabs(key: string): Promise<string | null> {
  if (!channel) return Promise.resolve(null)
  return new Promise((resolve) => {
    const id = Math.random().toString(36).slice(2)
    const finish = (value: string | null) => {
      clearTimeout(timer)
      channel.removeEventListener('message', onMessage)
      resolve(value)
    }
    const onMessage = (event: MessageEvent<Message>) => {
      const message = event.data
      if (message.type !== 'have' || message.id !== id) return
      sessionStorage.setItem(key, message.value)
      finish(message.value)
    }
    const timer = setTimeout(() => finish(null), ASK_TIMEOUT_MS)
    channel.addEventListener('message', onMessage)
    channel.postMessage({ type: 'ask', id, key } satisfies Message)
  })
}

export const sessionStore = {
  async getItem(key: string): Promise<string | null> {
    if (!tabOnly(key)) return localStorage.getItem(key)
    const own = sessionStorage.getItem(key)
    if (own !== null) return own
    const saved = localStorage.getItem(key)
    if (saved !== null) {
      localStorage.removeItem(key)
      // A sign-in from before this option existed: keep it, for this browser session.
      if (rememberUntil() === null) {
        sessionStorage.setItem(key, saved)
        return saved
      }
      // Otherwise it's left from a "Keep me signed in" period that has ended.
    }
    return askOtherTabs(key)
  },
  setItem(key: string, value: string) {
    if (!tabOnly(key)) {
      localStorage.setItem(key, value)
      sessionStorage.removeItem(key)
      return
    }
    sessionStorage.setItem(key, value)
    localStorage.removeItem(key)
    channel?.postMessage({ type: 'set', key, value } satisfies Message)
  },
  removeItem(key: string) {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
    channel?.postMessage({ type: 'remove', key } satisfies Message)
  },
}
