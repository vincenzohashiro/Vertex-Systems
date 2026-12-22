import { useEffect, useState } from 'react'

export type SiteTheme = 'light' | 'dark'

const STORAGE_KEY = 'vertex-site-theme'

function initialTheme(): SiteTheme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Storage blocked (private mode etc.): fall through to the default.
  }
  // The brand is dark navy, so the site starts dark unless the visitor chose light.
  return 'dark'
}

/**
 * Public-site theme. Starts from the visitor's saved choice, else dark (the
 * brand's dark navy). The toggle in the navigation switches and remembers it.
 */
export function useSiteTheme() {
  const [theme, setTheme] = useState<SiteTheme>(initialTheme)

  // Paint the area outside the page (overscroll, short pages) to match.
  useEffect(() => {
    const previous = document.body.style.backgroundColor
    document.body.style.backgroundColor = theme === 'dark' ? '#0b1426' : '#f3f5f8'
    return () => {
      document.body.style.backgroundColor = previous
    }
  }, [theme])

  const toggle = () => {
    const next: SiteTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Not persisted; the choice still applies for this visit.
    }
  }

  return { theme, toggle }
}
