import { Link } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'

export function AppHeader() {
  const { username, logout } = useAuth()
  return (
    <header className="app-header">
      <Link className="brand" to={ROUTES.HOME}>
        <img src="/favicon.svg" alt="" width="28" height="28" />
        Docker Overview
      </Link>
      <span className="muted">{username}</span>
      <button type="button" className="button" onClick={logout}>
        Se déconnecter
      </button>
    </header>
  )
}
