import { useState } from 'react'
import ChatPanel from '../components/ChatPanel'
import TaskAssistantPanel from '../components/TaskAssistantPanel'
import TaskFilterBar from '../components/TaskFilterBar'
import TaskForm from '../components/TaskForm'
import TaskList from '../components/TaskList'
import { useInvalidateTasks, useTasks } from '../hooks/useTasks'
import type { Task, TaskFilters } from '../types'

interface TasksPageProps {
  onLogout: () => void
}

/**
 * Main page: task list + creation form + AI chat.
 *
 * Server state (the task list) lives in React Query: creating, updating or
 * deleting a task, or the chat creating one, invalidates the "tasks" queries
 * and the list refetches. Only UI state (filters, selected task) is local.
 */
export default function TasksPage({ onLogout }: TasksPageProps) {
  const [filters, setFilters] = useState<TaskFilters>({})
  const [assistedTask, setAssistedTask] = useState<Task | null>(null)
  const tasksQuery = useTasks(filters)
  const invalidateTasks = useInvalidateTasks()

  return (
    <main className="container">
      <header className="row between">
        <h1>Minhas tarefas</h1>
        <button className="secondary" onClick={onLogout}>
          Sair
        </button>
      </header>

      <div className="grid">
        <section className="stack">
          <TaskForm />
          <TaskFilterBar filters={filters} onChange={setFilters} />
          <TaskList
            tasks={tasksQuery.data?.items ?? []}
            total={tasksQuery.data?.total ?? 0}
            isLoading={tasksQuery.isPending}
            error={tasksQuery.error}
            onRetry={() => tasksQuery.refetch()}
            filtered={Boolean(filters.status || filters.priority)}
            onAssist={setAssistedTask}
          />
        </section>

        <ChatPanel onTaskCreated={() => invalidateTasks()} />
      </div>

      {assistedTask && (
        <TaskAssistantPanel task={assistedTask} onClose={() => setAssistedTask(null)} />
      )}
    </main>
  )
}
