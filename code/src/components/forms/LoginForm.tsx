import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, explainError } from '@/api/http/ApiError'
import { useAuth } from '@/hooks/useAuth'

interface LoginFormProps {
  readonly onSuccess: () => void
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const { login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      await login(username, password)
      onSuccess()
    } catch (cause) {
      const refused = cause instanceof ApiError && cause.status === 401
      setError(refused ? 'Utilisateur ou mot de passe refusé.' : explainError(cause))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Utilisateur
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          aria-describedby="login-error"
          required
        />
      </label>
      <label>
        Mot de passe
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          aria-describedby="login-error"
          required
        />
      </label>
      <p id="login-error" role="alert" className="failed">
        {error}
      </p>
      <button type="submit" className="button button-primary" disabled={isSubmitting}>
        {isSubmitting ? 'Connexion…' : 'Se connecter'}
      </button>
    </form>
  )
}
