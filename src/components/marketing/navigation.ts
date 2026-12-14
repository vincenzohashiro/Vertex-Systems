import { useLocation, useNavigate } from 'react-router-dom'

// Home page sections reachable from the nav and footer.
export const sectionNav = [
  { id: 'build', label: 'Solutions' },
  { id: 'systems', label: 'Systems' },
  { id: 'work', label: 'Work' },
  { id: 'industries', label: 'Industries' },
  { id: 'process', label: 'Process' },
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
