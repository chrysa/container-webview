import { Navigate, useNavigate } from 'react-router-dom'
import { LoginForm } from '@/components/forms/LoginForm'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'
import { usePageTitle } from '@/hooks/usePageTitle'

export function LoginPage() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  usePageTitle('Connexion')

  if (isAuthenticated) return <Navigate to={ROUTES.HOME} replace />

  return (
    <div className="login">
      <img src="/favicon.svg" alt="" width="48" height="48" />
      <h1>Docker Overview</h1>
      <LoginForm onSuccess={() => navigate(ROUTES.HOME, { replace: true })} />
    </div>
  )
}
