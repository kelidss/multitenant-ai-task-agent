import { ClipboardList, SearchX, Trash2, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { departmentColor } from '../departments'
import { useDeleteTask, useUpdateTask } from '../hooks/useTasks'
import { useToast } from '../hooks/useToast'
import { errorMessage, formatDate, STATUS_LABELS } from '../labels'
import type { Task, TaskStatus } from '../types'
import PriorityTag from './PriorityTag'
import StatusIcon from './StatusIcon'
import AiMark from './AiMark'

interface TaskListProps {
  tasks: Task[]
  isLoading: boolean
  error: Error | null
  onRetry: () => void
  filtered: boolean
  onOpen: (task: Task) => void
  onAssist: (task: Task) => void
  onCreate: () => void
  onClearFilters: () => void
}

/** The tasks as a compact table, with loading / error / empty states. */
export default function TaskList({
  tasks,
  isLoading,
  error,
  onRetry,
  filtered,
  onOpen,
  onAssist,
  onCreate,
  onClearFilters,
}: TaskListProps) {
  const updateTask = useUpdateTask()
  const deleteTask = useDeleteTask()
  const toast = useToast()
  // Row waiting for the delete confirmation (shown inside the row).
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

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
    deleteTask.mutate(task.id, {
      onSuccess: () => toast.success(`Tarefa "${task.title}" excluída.`),
      onError: (err) => toast.error(errorMessage(err)),
      onSettled: () => setConfirmingId(null),
    })
  }

  if (error) {
    return (
      <div className="empty-state card" role="alert">
        <span className="empty-icon" aria-hidden="true">
          <TriangleAlert size={22} />
        </span>
        <strong>Não foi possível carregar as tarefas</strong>
        <p className="muted small">{errorMessage(error)}</p>
        <button onClick={onRetry}>Tentar novamente</button>
      </div>
    )
  }

  if (!isLoading && tasks.length === 0) {
    return filtered ? (
      <div className="empty-state card">
        <span className="empty-icon" aria-hidden="true">
          <SearchX size={22} />
        </span>
        <strong>Nenhuma tarefa com esses filtros</strong>
        <button className="secondary" onClick={onClearFilters}>
          Limpar filtros
        </button>
      </div>
    ) : (
      <div className="empty-state card">
        <span className="empty-icon" aria-hidden="true">
          <ClipboardList size={22} />
        </span>
        <strong>Você ainda não tem tarefas</strong>
        <p className="muted small">Crie a primeira ou peça ao assistente no chat.</p>
        <button onClick={onCreate}>Adicionar tarefa</button>
      </div>
    )
  }

  return (
    <div className="task-table" role="table" aria-label="Tarefas" aria-busy={isLoading}>
      <div className="task-row task-head" role="row">
        <span role="columnheader">Tarefa</span>
        <span role="columnheader">Prioridade</span>
        <span role="columnheader">Status</span>
        <span role="columnheader">Criada</span>
        <span role="columnheader" className="sr-only">
          Ações
        </span>
      </div>

      {isLoading
        ? [0, 1, 2, 3].map((index) => (
            <div key={index} className="task-row" role="row" aria-hidden="true">
              <span className="skeleton" style={{ width: '70%' }} />
              <span className="skeleton" style={{ width: '60%' }} />
              <span className="skeleton" style={{ width: '70%' }} />
              <span className="skeleton" style={{ width: '50%' }} />
              <span />
            </div>
          ))
        : tasks.map((task) => {
            const open = task.priority === 'urgent' && task.status !== 'completed'
            return (
              <div
                key={task.id}
                role="row"
                className={`task-row${task.status === 'completed' ? ' completed' : ''}${
                  open ? ' urgent' : ''
                }`}
              >
                <span role="cell" className="task-cell-title">
                  <StatusIcon status={task.status} />
                  <span className="task-cell-text">
                    <button className="link-button task-name" onClick={() => onOpen(task)}>
                      {task.title}
                    </button>
                    <span className="card-department">
                      <span
                        className="dot"
                        style={{ background: departmentColor(task.department) }}
                      />
                      {task.department}
                    </span>
                  </span>
                </span>
                <span role="cell">
                  <PriorityTag priority={task.priority} />
                </span>
                <span role="cell">
                  <select
                    className="small"
                    aria-label={`Status de ${task.title}`}
                    value={task.status}
                    onChange={(e) => handleStatusChange(task, e.target.value as TaskStatus)}
                  >
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </span>
                <span role="cell" className="muted small">
                  {formatDate(task.created_at)}
                </span>
                <span role="cell" className="task-actions">
                  {confirmingId === task.id ? (
                    <span className="row confirm-delete">
                      <span className="small">Excluir?</span>
                      <button
                        className="ghost small"
                        disabled={deleteTask.isPending}
                        onClick={() => setConfirmingId(null)}
                      >
                        Não
                      </button>
                      <button
                        className="danger small"
                        disabled={deleteTask.isPending}
                        onClick={() => handleDelete(task)}
                      >
                        Sim
                      </button>
                    </span>
                  ) : (
                    <>
                      <button
                        className="ghost icon-button"
                        aria-label={`Analisar ${task.title} com IA`}
                        title="Analisar com IA"
                        onClick={() => onAssist(task)}
                      >
                        <AiMark size="xs" />
                      </button>
                      <button
                        className="ghost icon-button delete-button"
                        aria-label={`Excluir ${task.title}`}
                        title="Excluir"
                        onClick={() => setConfirmingId(task.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </span>
              </div>
            )
          })}
    </div>
  )
}
