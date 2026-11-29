import { SquareCheckBig } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { login } from '../api/auth'
import { ApiError } from '../api/client'
import LoginPreview from '../components/LoginPreview'
import { errorMessage } from '../labels'

// Account created by seed/seed_data.py, so reviewers can try the app quickly.
const DEMO_ACCOUNT = { email: 'ana@example.com', password: 'password123' }

interface LoginPageProps {
  onLogin: () => void
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function signIn(emailValue: string, passwordValue: string) {
    setError(null)
    setLoading(true)
    try {
      await login(emailValue, passwordValue)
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    signIn(email, password)
  }

  function signInWithDemo() {
    setEmail(DEMO_ACCOUNT.email)
    setPassword(DEMO_ACCOUNT.password)
    signIn(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password)
  }

  return (
    <main className="login">
      <section className="login-form-side">
        <div className="brand">
          <span className="brand-logo" aria-hidden="true">
            <SquareCheckBig size={18} />
          </span>
          Tarefas
        </div>

        <form onSubmit={handleSubmit} className="login-form stack">
          <div>
            <h1>Bem-vindo de volta</h1>
            <p className="muted">Entre para ver e organizar suas tarefas.</p>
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

          <button type="submit" className="login-submit" disabled={loading}>
            {loading ? 'Entrando...' : 'Entrar'}
          </button>

          <div className="divider">
            <span>ou</span>
          </div>

          <button
            type="button"
            className="secondary"
            disabled={loading}
            onClick={signInWithDemo}
          >
            Entrar com a conta de demonstração
          </button>
          <p className="muted small demo-hint">
            Usa a conta {DEMO_ACCOUNT.email}, criada pelo seed com tarefas de exemplo.
          </p>
        </form>

        <p className="muted small">Desafio Técnico FullStack · FastAPI + PydanticAI + React</p>
      </section>

      <LoginPreview />
    </main>
  )
}
