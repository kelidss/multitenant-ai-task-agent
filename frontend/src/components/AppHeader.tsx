import { useMe } from '../hooks/useMe'

interface AppHeaderProps {
  onLogout: () => void
}

/** "Ana Souza" -> "AS". */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return (first + last).toUpperCase()
}

/** Top bar with the app name, the logged-in user and the logout button. */
export default function AppHeader({ onLogout }: AppHeaderProps) {
  const { data: user } = useMe()

  return (
    <header className="app-header">
      <div className="container row between">
        <div className="brand">
          <span className="brand-logo" aria-hidden="true">
            ✓
          </span>
          Tarefas
        </div>

        <div className="row">
          {user && (
            <div className="user">
              <span className="avatar" aria-hidden="true">
                {initials(user.full_name)}
              </span>
              <span className="user-info">
                <span className="user-name">{user.full_name}</span>
                <span className="user-email">{user.email}</span>
              </span>
            </div>
          )}
          <button className="secondary small" onClick={onLogout}>
            Sair
          </button>
        </div>
      </div>
    </header>
  )
}
