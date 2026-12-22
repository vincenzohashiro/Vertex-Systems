import { useLocation, useNavigate } from 'react-router-dom'

// The main pages, in navigation order.
export const pageNav = [
  { to: '/', label: 'Home' },
  { to: '/technologies', label: 'Technologies' },
  { to: '/operations', label: 'Operations' },
  { to: '/marketing', label: 'Marketing' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
]

/** Scrolls to a Home section, navigating to Home first when on another page. */
export function useGoToSection() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  return (id: string) => {
    if (pathname === '/') {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    } else {
      navigate('/', { state: { scrollTo: id } })
    }
  }
}
