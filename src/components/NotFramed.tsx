import { Outlet } from 'react-router-dom'

// Stops another site from showing the CRM inside a frame and tricking someone
// into clicking or typing into it (clickjacking). GitHub Pages can't send the
// header that normally does this, so the page checks for itself.
export default function NotFramed() {
  if (window.self === window.top) return <Outlet />
  return (
    <p className="p-6 text-sm">
      For your security the CRM can't be opened inside another site.{' '}
      <a href={window.location.href} target="_top" rel="noopener noreferrer" className="underline">
        Open it directly
      </a>
      .
    </p>
  )
}
