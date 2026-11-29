import { ClipboardList, SearchX, Sparkles, TriangleAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useDeleteTask, useUpdateTask } from '../hooks/useTasks'
import { useToast } from '../hooks/useToast'
import { errorMessage, formatDate, STATUS_LABELS } from '../labels'
import type { Task, TaskStatus } from '../types'
import PriorityTag from './PriorityTag'

interface TaskListProps {
  tasks: Task[]
  total: number
  isLoading: boolean
  error: Error | null
  onRetry: () => void
  filtered: boolean
  onOpen: (task: Task) => void
  onAssist: (task: Task) => void
  onCreate: () => void
  onClearFilters: () => void
  /** Rendered between the title and the list (the filters). */
  toolbar?: ReactNode
}

/** The user's tasks, with loading / error / empty states and actions. */
export default function TaskList({
  tasks,
  total,
  isLoading,
  error,
  onRetry,
  filtered,
  onOpen,
  onAssist,
onCreate,
  onClearFilters,
  toolbar,
}: TaskListProps) {
  const updateTask = useUpdateTask()
  const deleteTask = useDeleteTask()
  const toast = useToast()

  function handleStatusChange(task: Task, status: TaskStatus) {
    updateTask.mutate(
      { id: task.id, data: { status } },
      {
        onSuccess: () => toast.success(`Status alterado para "${STATUS_LABELS[status]}".`),
        onError: (err) => toast.error(errorMessage(err)),
      },
    )
  }

  // Task waiting for the delete confirmation (shown inside its own card).
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  function handleDelete(task: Task) {
    deleteTask.mutate(task.id, {
      onSuccess: () => toast.success(`Tarefa "${task.title}" excluída.`),
      onError: (err) => toast.error(errorMessage(err)),
      onSettled: () => setConfirmingId(null),
    })
  }

  return (
    <section className="card stack">
      <div className="row between">
        <h2>
          Tarefas <span className="count">{total}</span>
        </h2>
      </div>
      {toolbar}

      {isLoading ? (
        <ul className="task-list" aria-busy="true" aria-label="Carregando tarefas">
          {[0, 1, 2].map((index) => (
            <li key={index} className="task skeleton-task">
              <span className="skeleton" style={{ width: '55%' }} />
              <span className="skeleton" style={{ width: '80%' }} />
              <span className="skeleton" style={{ width: '30%' }} />
            </li>
          ))}
        </ul>
      ) : error ? (
        <div className="empty-state" role="alert">
          <span className="empty-icon" aria-hidden="true">
            <TriangleAlert size={22} />
          </span>
          <strong>Não foi possível carregar as tarefas</strong>
          <p className="muted small">{errorMessage(error)}</p>
          <button onClick={onRetry}>Tentar novamente</button>
        </div>
      ) : tasks.length === 0 ? (
        filtered ? (
          <div className="empty-state">
            <span className="empty-icon" aria-hidden="true">
              <SearchX size={22} />
            </span>
            <strong>Nenhuma tarefa com esses filtros</strong>
            <button className="secondary" onClick={onClearFilters}>
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-icon" aria-hidden="true">
              <ClipboardList size={22} />
            </span>
            <strong>Você ainda não tem tarefas</strong>
            <p className="muted small">
              Crie a primeira pelo botão abaixo ou peça ao assistente no chat.
            </p>
            <button onClick={onCreate}>+ Nova tarefa</button>
          </div>
        )
      ) : (
        <ul className="task-list">
          {tasks.map((task) => (
            <li key={task.id} className={`task priority-border-${task.priority}`}>
              <div className="row between wrap">
                <button
                  className={`task-title link-button${task.status === 'completed' ? ' done' : ''}`}
                  onClick={() => onOpen(task)}
                >
                  {task.title}
                </button>
                <PriorityTag priority={task.priority} />
              </div>
              {task.description && <p className="task-description">{task.description}</p>}
              <div className="row between wrap">
                <span className="task-meta">
                  {task.department} · criada em {formatDate(task.created_at)}
                </span>
                {confirmingId === task.id ? (
                  <div className="row wrap confirm-delete" role="group">
                    <span className="small">Excluir esta tarefa?</span>
                    <button
                      className="ghost small"
                      disabled={deleteTask.isPending}
                      onClick={() => setConfirmingId(null)}
                    >
                      Cancelar
                    </button>
                    <button
                      className="danger small"
                      disabled={deleteTask.isPending}
                      onClick={() => handleDelete(task)}
                    >
                      {deleteTask.isPending ? 'Excluindo...' : 'Sim, excluir'}
                    </button>
                  </div>
                ) : (
                  <div className="row wrap">
                    <select
                      className="small"
                      aria-label={`Status de ${task.title}`}
                      value={task.status}
                      disabled={updateTask.isPending}
                      onChange={(e) =>
                        handleStatusChange(task, e.target.value as TaskStatus)
                      }
                    >
                      {Object.entries(STATUS_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <button className="secondary small" onClick={() => onAssist(task)}>
                      <Sparkles size={15} /> Ajuda da IA
                    </button>
                    <button
                      className="danger-ghost small"
                      onClick={() => setConfirmingId(task.id)}
                    >
                      Excluir
                    </button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
