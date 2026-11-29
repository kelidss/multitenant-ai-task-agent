import { SquareCheckBig } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { login } from '../api/auth'
import { ApiError } from '../api/client'
import { errorMessage } from '../labels'

interface LoginPageProps {
  onLogin: () => void
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(email, password)
      onLogin()
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? 'E-mail ou senha inválidos.'
          : errorMessage(err),
      )
      setLoading(false)
    }
  }

  return (
    <main className="login">
      <div className="login-box stack">
        <div className="brand login-brand">
          <span className="brand-logo" aria-hidden="true">
            <SquareCheckBig size={18} />
          </span>
          Tarefas
        </div>

        <form onSubmit={handleSubmit} className="card stack">
          <div>
            <h1>Entrar</h1>
            <p className="muted small">Organize suas tarefas com a ajuda da IA.</p>
          </div>

          <label className="field">
            E-mail
            <input
              type="email"
              placeholder="voce@exemplo.com"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="field">
            Senha
            <input
              type="password"
              placeholder="Sua senha"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {error && (
            <p className="alert" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </main>
  )
}
