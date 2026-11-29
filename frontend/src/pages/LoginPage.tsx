import { ListChecks, MessageSquareText, SquareCheckBig, SquareKanban } from 'lucide-react'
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
        </form>

        <p className="muted small">Desafio Técnico FullStack · FastAPI + PydanticAI + React</p>
      </section>

      <section className="login-showcase" aria-hidden="true">
        <div className="showcase-content">
          <h2>Suas tarefas organizadas, com um assistente de IA ao lado.</h2>
          <ul className="showcase-features">
            <li>
              <MessageSquareText size={18} />
              <span>
                <strong>Crie tarefas conversando</strong>
                Descreva o que precisa e o assistente cadastra para você.
              </span>
            </li>
            <li>
              <ListChecks size={18} />
              <span>
                <strong>Plano de execução</strong>
                Estimativa, passos, riscos e perguntas para cada tarefa.
              </span>
            </li>
            <li>
              <SquareKanban size={18} />
              <span>
                <strong>Quadro por status</strong>
                Arraste as tarefas entre Pendente, Em andamento e Concluída.
              </span>
            </li>
          </ul>

          <div className="showcase-board">
            {[3, 2, 1].map((cards, column) => (
              <div key={column} className="showcase-column">
                <span className="showcase-heading" />
                {Array.from({ length: cards }, (_, index) => (
                  <span key={index} className="showcase-card">
                    <span />
                    <span />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
