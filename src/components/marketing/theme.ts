import { useEffect, useState } from 'react'

export type SiteTheme = 'light' | 'dark'

const STORAGE_KEY = 'vertex-site-theme'

function initialTheme(): SiteTheme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Storage blocked (private mode etc.): fall through to the OS setting.
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/**
 * Public-site theme. Starts from the visitor's saved choice, else their OS
 * setting, and follows OS changes until they pick one with the toggle.
 */
export function useSiteTheme() {
  const [theme, setTheme] = useState<SiteTheme>(initialTheme)
  const [chosen, setChosen] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== null
    } catch {
      return false
    }
  })

  useEffect(() => {
    if (chosen) return
    const media = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!media) return
    const onChange = (e: MediaQueryListEvent) => setTheme(e.matches ? 'dark' : 'light')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [chosen])

  // Paint the area outside the page (overscroll, short pages) to match.
  useEffect(() => {
    const previous = document.body.style.backgroundColor
    document.body.style.backgroundColor = theme === 'dark' ? '#0f1520' : '#f3f5f8'
    return () => {
      document.body.style.backgroundColor = previous
    }
  }, [theme])

  const toggle = () => {
    const next: SiteTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    setChosen(true)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Not persisted; the choice still applies for this visit.
    }
  }

  return { theme, toggle }
}
