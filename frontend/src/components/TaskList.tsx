import { useDeleteTask, useUpdateTask } from '../hooks/useTasks'
import { errorMessage, PRIORITY_LABELS, STATUS_LABELS } from '../labels'
import type { Task, TaskStatus } from '../types'

interface TaskListProps {
  tasks: Task[]
  total: number
  isLoading: boolean
  error: Error | null
  onRetry: () => void
  filtered: boolean
  onAssist: (task: Task) => void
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
}: TaskListProps) {
  const updateTask = useUpdateTask()
  const deleteTask = useDeleteTask()
  const actionError = updateTask.error ?? deleteTask.error

  function handleDelete(task: Task) {
    if (window.confirm(`Excluir a tarefa "${task.title}"?`)) {
      deleteTask.mutate(task.id)
    }
  }

  return (
    <section className="card">
      <h2>Tarefas ({total})</h2>

      {actionError && (
        <p className="error" role="alert">
          {errorMessage(actionError)}
        </p>
      )}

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
            <li key={task.id} className="task">
              <div className="row between wrap">
                <strong className={task.status === 'completed' ? 'done' : undefined}>
                  {task.title}
                </strong>
                <span className={`badge priority-${task.priority}`}>
                  {PRIORITY_LABELS[task.priority]}
                </span>
              </div>
              {task.description && <p className="muted small">{task.description}</p>}
              <div className="row between wrap">
                <span className="muted small">{task.department}</span>
                <div className="row wrap">
                  <select
                    aria-label={`Status de ${task.title}`}
                    value={task.status}
                    disabled={updateTask.isPending}
                    onChange={(e) =>
                      updateTask.mutate({
                        id: task.id,
                        data: { status: e.target.value as TaskStatus },
                      })
                    }
                  >
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <button onClick={() => onAssist(task)}>Pedir ajuda à IA</button>
                  <button
                    className="danger"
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
