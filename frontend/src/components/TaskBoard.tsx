import { Plus, TriangleAlert } from 'lucide-react'
import { useState, type DragEvent } from 'react'
import { useDeleteTask, useUpdateTask } from '../hooks/useTasks'
import { useToast } from '../hooks/useToast'
import { errorMessage, STATUS_LABELS } from '../labels'
import type { Task, TaskStatus } from '../types'
import StatusIcon from './StatusIcon'
import TaskCard from './TaskCard'

interface TaskBoardProps {
  tasks: Task[]
  isLoading: boolean
  error: Error | null
  onRetry: () => void
  onOpen: (task: Task) => void
  onAssist: (task: Task) => void
  onCreate: () => void
}

const COLUMNS = Object.keys(STATUS_LABELS) as TaskStatus[]

/** Kanban board with one column per status. */
export default function TaskBoard({
  tasks,
  isLoading,
  error,
  onRetry,
  onOpen,
  onAssist,
onCreate,
}: TaskBoardProps) {
  const updateTask = useUpdateTask()
  const deleteTask = useDeleteTask()
  const toast = useToast()
  // Column under the card being dragged (highlighted as the drop target).
  const [dropTarget, setDropTarget] = useState<TaskStatus | null>(null)

  function handleDrop(event: DragEvent<HTMLElement>, status: TaskStatus) {
    event.preventDefault()
    setDropTarget(null)
    const task = tasks.find((item) => item.id === event.dataTransfer.getData('text/plain'))
    if (task) move(task, status)
  }

  function move(task: Task, status: TaskStatus) {
    if (task.status === status) return
    updateTask.mutate(
      { id: task.id, data: { status } },
      {
        onSuccess: () => toast.success(`"${task.title}" movida para ${STATUS_LABELS[status]}.`),
        onError: (err) => toast.error(errorMessage(err)),
      },
    )
  }

  function remove(task: Task) {
    deleteTask.mutate(task.id, {
      onSuccess: () => toast.success(`Tarefa "${task.title}" excluída.`),
      onError: (err) => toast.error(errorMessage(err)),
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

  return (
    <div className="board">
      {COLUMNS.map((status) => {
        const columnTasks = tasks.filter((task) => task.status === status)
        return (
          <section
            key={status}
            className={`board-column status-${status}${
              dropTarget === status ? ' drop-target' : ''
            }`}
            aria-label={STATUS_LABELS[status]}
            onDragOver={(event) => {
              event.preventDefault()
              event.dataTransfer.dropEffect = 'move'
              if (dropTarget !== status) setDropTarget(status)
            }}
            onDragLeave={(event) => {
              // Ignore moves between elements inside the column.
              if (!event.currentTarget.contains(event.relatedTarget as Node)) setDropTarget(null)
            }}
            onDrop={(event) => handleDrop(event, status)}
          >
            <header className="column-header">
              <StatusIcon status={status} />
              <span className="column-title">{STATUS_LABELS[status]}</span>
              <span className="column-count">{isLoading ? '–' : columnTasks.length}</span>
              {status === 'pending' && (
                <button
                  className="ghost icon-button column-add"
                  aria-label="Adicionar tarefa"
                  onClick={onCreate}
                >
                  <Plus size={16} />
                </button>
              )}
            </header>

            <div className="column-body">
              {isLoading ? (
                [0, 1].map((index) => (
                  <div key={index} className="board-card skeleton-card" aria-hidden="true">
                    <span className="skeleton" style={{ width: '30%' }} />
                    <span className="skeleton" style={{ width: '80%' }} />
                    <span className="skeleton" style={{ width: '60%' }} />
                  </div>
                ))
              ) : columnTasks.length === 0 ? (
                <p className="column-empty">Nenhuma tarefa</p>
              ) : (
                columnTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    deleting={deleteTask.isPending && deleteTask.variables === task.id}
                    onOpen={onOpen}
                    onAssist={onAssist}
                    onMove={move}
                    onDelete={remove}
                  />
                ))
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}
