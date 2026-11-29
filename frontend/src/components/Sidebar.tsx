import { LayoutDashboard, LogOut, Sparkles, SquareCheckBig } from 'lucide-react'
import { departmentColor, sameDepartment, type DepartmentCount } from '../departments'
import { useMe } from '../hooks/useMe'
import { initials } from '../labels'

interface SidebarProps {
  open: boolean
  departments: DepartmentCount[]
  total: number
  selected: string | null
  onSelect: (department: string | null) => void
  onOpenChat: () => void
  onLogout: () => void
  onClose: () => void
}

/** Left navigation: menu, departments (filters the tasks) and the user. */
export default function Sidebar({
  open,
  departments,
  total,
  selected,
  onSelect,
  onOpenChat,
  onLogout,
  onClose,
}: SidebarProps) {
  const { data: user } = useMe()

  function select(department: string | null) {
    onSelect(department)
    onClose()
  }

  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`sidebar${open ? ' open' : ''}`}>
        <div className="brand">
          <span className="brand-logo" aria-hidden="true">
            <SquareCheckBig size={18} />
          </span>
          Tarefas
        </div>

        <nav className="sidebar-section" aria-label="Menu">
          <button className="nav-item active" onClick={() => select(null)}>
            <LayoutDashboard size={18} aria-hidden="true" /> Minhas tarefas
          </button>
          <button
            className="nav-item"
            onClick={() => {
              onOpenChat()
              onClose()
            }}
          >
            <Sparkles size={18} aria-hidden="true" /> Assistente IA
          </button>
        </nav>

        <div className="sidebar-section">
          <span className="sidebar-title">Departamentos</span>
          <button
            className={`nav-item small${selected === null ? ' selected' : ''}`}
            aria-pressed={selected === null}
            onClick={() => select(null)}
          >
            <span className="dot" style={{ background: 'var(--text-muted)' }} />
            <span className="grow">Todos</span>
            <span className="nav-count">{total}</span>
          </button>
          {departments.map((department) => {
            const isSelected = selected !== null && sameDepartment(selected, department.name)
            return (
              <button
                key={department.name}
                className={`nav-item small${isSelected ? ' selected' : ''}`}
                aria-pressed={isSelected}
                onClick={() => select(department.name)}
              >
                <span
                  className="dot"
                  style={{ background: departmentColor(department.name) }}
                />
                <span className="grow">{department.name}</span>
                <span className="nav-count">{department.count}</span>
              </button>
            )
          })}
        </div>

        <div className="sidebar-footer">
          {user && (
            <div className="user">
              <span className="avatar" aria-hidden="true">
                {initials(user.full_name)}
              </span>
              <span className="user-info grow">
                <span className="user-name">{user.full_name}</span>
                <span className="user-email">{user.email}</span>
              </span>
            </div>
          )}
          <button className="secondary small with-icon" onClick={onLogout}>
            <LogOut size={15} aria-hidden="true" /> Sair
          </button>
        </div>
      </aside>
    </>
  )
}
