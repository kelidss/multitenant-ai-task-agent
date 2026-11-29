import { useState } from 'react'
import AppHeader from '../components/AppHeader'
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
  const [showForm, setShowForm] = useState(false)
  const tasksQuery = useTasks(filters)
  const invalidateTasks = useInvalidateTasks()

  return (
    <>
      <AppHeader onLogout={onLogout} />

      <main className="container">
        <div className="grid">
          <section className="stack">
            <div className="row between wrap page-title">
              <div>
                <h1>Minhas tarefas</h1>
                <p className="muted">
                  Crie tarefas pelo formulário ou peça ao assistente no chat.
                </p>
              </div>
              {!showForm && (
                <button onClick={() => setShowForm(true)}>+ Nova tarefa</button>
              )}
            </div>

            {showForm && <TaskForm onClose={() => setShowForm(false)} />}
            <TaskList
              toolbar={<TaskFilterBar filters={filters} onChange={setFilters} />}
              tasks={tasksQuery.data?.items ?? []}
              total={tasksQuery.data?.total ?? 0}
              isLoading={tasksQuery.isPending}
              error={tasksQuery.error}
              onRetry={() => tasksQuery.refetch()}
              filtered={Boolean(filters.status || filters.priority)}
              onAssist={setAssistedTask}
              onCreate={() => setShowForm(true)}
              onClearFilters={() => setFilters({})}
            />
          </section>

          <ChatPanel onTaskCreated={() => invalidateTasks()} />
        </div>

        {assistedTask && (
          <TaskAssistantPanel task={assistedTask} onClose={() => setAssistedTask(null)} />
        )}
      </main>
    </>
  )
}
