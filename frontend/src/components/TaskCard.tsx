import { Calendar, Ellipsis, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { departmentColor } from '../departments'
import { formatDate, STATUS_LABELS } from '../labels'
import type { Task, TaskStatus } from '../types'
import StatusIcon from './StatusIcon'
import PriorityTag from './PriorityTag'
import AiMark from './AiMark'

interface TaskCardProps {
  task: Task
  deleting: boolean
  onOpen: (task: Task) => void
  onAssist: (task: Task) => void
  onMove: (task: Task, status: TaskStatus) => void
  onDelete: (task: Task) => void
}

const STATUSES = Object.keys(STATUS_LABELS) as TaskStatus[]

/** Kanban card: priority, title, description, department and an actions menu. */
export default function TaskCard({
  task,
  deleting,
  onOpen,
  onAssist,
  onMove,
  onDelete,
}: TaskCardProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [dragging, setDragging] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close the menu on a click outside it or on Esc.
  useEffect(() => {
    if (!menuOpen) return
    function onPointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  function choose(action: () => void) {
    setMenuOpen(false)
    action()
  }

  const classes = ['board-card']
  if (task.status === 'completed') classes.push('completed')
  // Open urgent work is highlighted; once completed it is no longer urgent.
  else if (task.priority === 'urgent') classes.push('urgent')
  if (dragging) classes.push('dragging')

  return (
    <article
      className={classes.join(' ')}
      draggable={!confirming}
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', task.id)
        event.dataTransfer.effectAllowed = 'move'
        setDragging(true)
      }}
      onDragEnd={() => setDragging(false)}
    >
      <div className="row between">
        <PriorityTag priority={task.priority} />

        <div className="card-menu" ref={menuRef}>
          <button
            className="ghost icon-button"
            aria-label={`Ações da tarefa ${task.title}`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Ellipsis size={16} />
          </button>
          {menuOpen && (
            <div className="menu" role="menu">
              <button role="menuitem" onClick={() => choose(() => onAssist(task))}>
                <AiMark size="xs" /> Analisar com IA
              </button>
              <span className="menu-label">Mover para</span>
              {STATUSES.filter((status) => status !== task.status).map((status) => (
                <button
                  key={status}
                  role="menuitem"
                  onClick={() => choose(() => onMove(task, status))}
                >
                  <StatusIcon status={status} /> {STATUS_LABELS[status]}
                </button>
              ))}
              <hr />
              <button
                role="menuitem"
                className="menu-danger"
                onClick={() => choose(() => setConfirming(true))}
              >
                <Trash2 size={15} /> Excluir
              </button>
            </div>
          )}
        </div>
      </div>

      <h3 className="card-title">
        {/* Stretched over the whole card: clicking anywhere opens the details. */}
        <button className="card-open" onClick={() => onOpen(task)}>
          {task.title}
        </button>
      </h3>
      {task.description && <p className="card-description">{task.description}</p>}

      <div className="card-footer">
        <span className="card-department">
          <span className="dot" style={{ background: departmentColor(task.department) }} />
          {task.department}
        </span>
        <span className="card-date">
          <Calendar size={13} aria-hidden="true" />
          {formatDate(task.created_at)}
        </span>
      </div>

      {confirming && (
        <div className="row wrap confirm-delete" role="group">
          <span className="small grow">Excluir esta tarefa?</span>
          <button className="ghost small" disabled={deleting} onClick={() => setConfirming(false)}>
            Cancelar
          </button>
          <button className="danger small" disabled={deleting} onClick={() => onDelete(task)}>
            {deleting ? 'Excluindo...' : 'Excluir'}
          </button>
        </div>
      )}
    </article>
  )
}
