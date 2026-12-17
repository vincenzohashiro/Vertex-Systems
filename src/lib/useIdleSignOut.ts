import { useEffect } from 'react'
import { authNotes } from './supabase'

/** Signed out after this long with no clicks, typing or scrolling in any CRM tab. */
export const IDLE_LIMIT_MS = 30 * 60 * 1000

const CHECK_EVERY_MS = 30 * 1000
const SAVE_AT_MOST_EVERY_MS = 15 * 1000

export const markActive = () => localStorage.setItem(authNotes.lastActive, String(Date.now()))

/**
 * Signs the CRM out of a browser nobody is using, such as a shared or office
 * computer left open. Activity is stored in localStorage, so working in one tab
 * keeps the others signed in too.
 */
export function useIdleSignOut(enabled: boolean, signOut: () => Promise<void>) {
  useEffect(() => {
    if (!enabled) return
    const lastActive = () => Number(localStorage.getItem(authNotes.lastActive)) || 0

    const check = () => {
      if (Date.now() - lastActive() < IDLE_LIMIT_MS) return
      sessionStorage.setItem(authNotes.notice, 'You were signed out after 30 minutes without activity.')
      void signOut()
    }
    // A session saved before this feature has no time yet: start counting now.
    if (!lastActive()) markActive()
    check()

    let lastSaved = 0
    const onActivity = () => {
      if (Date.now() - lastSaved < SAVE_AT_MOST_EVERY_MS) return
      lastSaved = Date.now()
      markActive()
    }
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
    events.forEach((name) => window.addEventListener(name, onActivity, { passive: true }))
    const timer = window.setInterval(check, CHECK_EVERY_MS)
    // Timers are slowed in background tabs and paused while a laptop sleeps.
    document.addEventListener('visibilitychange', check)
    return () => {
      events.forEach((name) => window.removeEventListener(name, onActivity))
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [enabled, signOut])
}
