import { Menu, Plus, Search, Sparkles } from 'lucide-react'
import { useMe } from '../hooks/useMe'
import { initials } from '../labels'

interface TopbarProps {
  search: string
  onSearch: (value: string) => void
  onOpenMenu: () => void
  onOpenChat: () => void
  onAddTask: () => void
}

/** Top bar: search, AI assistant, new task and the user avatar. */
export default function Topbar({
  search,
  onSearch,
  onOpenMenu,
  onOpenChat,
  onAddTask,
}: TopbarProps) {
  const { data: user } = useMe()

  return (
    <header className="topbar">
      <button className="ghost icon-button menu-button" aria-label="Abrir menu" onClick={onOpenMenu}>
        <Menu size={20} />
      </button>

      <label className="search">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          placeholder="Buscar tarefas..."
          aria-label="Buscar tarefas pelo título"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
        />
      </label>

      <div className="row topbar-actions">
        <button className="secondary with-icon" onClick={onOpenChat}>
          <Sparkles size={16} aria-hidden="true" />
          <span className="hide-mobile">Assistente IA</span>
        </button>
        <button className="with-icon" onClick={onAddTask}>
          <Plus size={16} aria-hidden="true" />
          <span className="hide-mobile">Adicionar tarefa</span>
        </button>
        {user && (
          <span className="avatar" title={user.full_name} aria-hidden="true">
            {initials(user.full_name)}
          </span>
        )}
      </div>
    </header>
  )
}
