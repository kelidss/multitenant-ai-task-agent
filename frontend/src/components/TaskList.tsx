import type { ReactNode } from 'react'
import { useDeleteTask, useUpdateTask } from '../hooks/useTasks'
import { useToast } from '../hooks/useToast'
import { errorMessage, formatDate, PRIORITY_LABELS, STATUS_LABELS } from '../labels'
import type { Task, TaskStatus } from '../types'

interface TaskListProps {
  tasks: Task[]
  total: number
  isLoading: boolean
  error: Error | null
  onRetry: () => void
  filtered: boolean
  onAssist: (task: Task) => void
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
  onAssist,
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

  function handleDelete(task: Task) {
    if (window.confirm(`Excluir a tarefa "${task.title}"?`)) {
      deleteTask.mutate(task.id, {
        onSuccess: () => toast.success(`Tarefa "${task.title}" excluída.`),
        onError: (err) => toast.error(errorMessage(err)),
      })
    }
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
        <p className="muted">Carregando tarefas...</p>
      ) : error ? (
        <div className="stack">
          <p className="error" role="alert">
            Não foi possível carregar as tarefas. {errorMessage(error)}
          </p>
          <button onClick={onRetry}>Tentar novamente</button>
        </div>
      ) : tasks.length === 0 ? (
        <p className="muted">
          {filtered
            ? 'Nenhuma tarefa com esses filtros.'
            : 'Você ainda não tem tarefas. Crie uma no formulário ou peça ao assistente.'}
        </p>
      ) : (
        <ul className="task-list">
          {tasks.map((task) => (
            <li key={task.id} className={`task priority-border-${task.priority}`}>
              <div className="row between wrap">
                <span
                  className={`task-title${task.status === 'completed' ? ' done' : ''}`}
                >
                  {task.title}
                </span>
                <span className={`badge priority-${task.priority}`}>
                  {PRIORITY_LABELS[task.priority]}
                </span>
              </div>
              {task.description && <p className="task-description">{task.description}</p>}
              <div className="row between wrap">
                <span className="task-meta">
                  {task.department} · criada em {formatDate(task.created_at)}
                </span>
                <div className="row wrap">
                  <select
                    className="small"
                    aria-label={`Status de ${task.title}`}
                    value={task.status}
                    disabled={updateTask.isPending}
                    onChange={(e) => handleStatusChange(task, e.target.value as TaskStatus)}
                  >
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <button className="secondary small" onClick={() => onAssist(task)}>
                    ✨ Ajuda da IA
                  </button>
                  <button
                    className="danger-ghost small"
                    disabled={deleteTask.isPending}
                    onClick={() => handleDelete(task)}
                  >
                    Excluir
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
