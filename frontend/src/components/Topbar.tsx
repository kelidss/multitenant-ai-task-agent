import { Menu, Plus, Search } from 'lucide-react'
import { useEffect, useRef } from 'react'
import AiMark from './AiMark'

interface TopbarProps {
  search: string
  onSearch: (value: string) => void
  onOpenMenu: () => void
  onOpenChat: () => void
  onAddTask: () => void
}

/** Top bar: search (shortcut "/"), AI assistant and new task. */
export default function Topbar({
  search,
  onSearch,
  onOpenMenu,
  onOpenChat,
  onAddTask,
}: TopbarProps) {
  const searchRef = useRef<HTMLInputElement>(null)

  // "/" focuses the search from anywhere, unless the user is already typing.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target instanceof Element ? event.target : null
      const typing = target?.closest('input, textarea, select, [contenteditable="true"]')
      if (event.key === '/' && !typing) {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <header className="topbar">
      <button className="ghost icon-button menu-button" aria-label="Abrir menu" onClick={onOpenMenu}>
        <Menu size={20} />
      </button>

      <label className="search">
        <Search size={16} aria-hidden="true" />
        <input
          ref={searchRef}
          type="search"
          placeholder="Buscar tarefas..."
          aria-label="Buscar tarefas pelo título"
          aria-keyshortcuts="/"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              onSearch('')
              e.currentTarget.blur()
            }
          }}
        />
        {!search && (
          <kbd className="hide-mobile" aria-hidden="true">
            /
          </kbd>
        )}
      </label>

      <div className="row topbar-actions">
        <button className="secondary with-icon" onClick={onOpenChat}>
          <AiMark size="xs" />
          <span className="hide-mobile">Assistente IA</span>
        </button>
        <button className="with-icon" onClick={onAddTask}>
          <Plus size={16} aria-hidden="true" />
          <span className="hide-mobile">Adicionar tarefa</span>
        </button>
      </div>
    </header>
  )
}
