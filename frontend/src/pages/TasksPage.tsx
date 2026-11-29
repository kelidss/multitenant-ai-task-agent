import { useMemo, useState } from 'react'
import ChatPanel from '../components/ChatPanel'
import Sidebar from '../components/Sidebar'
import TaskAssistantPanel from '../components/TaskAssistantPanel'
import TaskForm from '../components/TaskForm'
import TaskList from '../components/TaskList'
import Topbar from '../components/Topbar'
import { countDepartments, sameDepartment } from '../departments'
import { useInvalidateTasks, useTasks } from '../hooks/useTasks'
import { PRIORITY_LABELS } from '../labels'
import type { Task, TaskPriority } from '../types'

interface TasksPageProps {
  onLogout: () => void
}

/**
 * Main page: sidebar + top bar + tasks, with the AI chat in a drawer.
 *
 * Server state (the task list) lives in React Query: creating, updating or
 * deleting a task, or the chat creating one, invalidates the "tasks" queries
 * and the list refetches. The priority filter goes to the API; department and
 * search are applied here, over the tasks already loaded.
 */
export default function TasksPage({ onLogout }: TasksPageProps) {
  const [priority, setPriority] = useState<TaskPriority | undefined>()
  const [department, setDepartment] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [assistedTask, setAssistedTask] = useState<Task | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const tasksQuery = useTasks({ priority })
  const invalidateTasks = useInvalidateTasks()

  const allTasks = useMemo(() => tasksQuery.data?.items ?? [], [tasksQuery.data])
  const departments = useMemo(() => countDepartments(allTasks), [allTasks])
  const tasks = useMemo(() => {
    const term = search.trim().toLowerCase()
    return allTasks.filter(
      (task) =>
        (department === null || sameDepartment(task.department, department)) &&
        (!term || task.title.toLowerCase().includes(term)),
    )
  }, [allTasks, department, search])

  const filtered = Boolean(priority || department || search.trim())

  function clearFilters() {
    setPriority(undefined)
    setDepartment(null)
    setSearch('')
  }

  return (
    <div className="app-shell">
      <Sidebar
        open={menuOpen}
        departments={departments}
        total={allTasks.length}
        selected={department}
        onSelect={setDepartment}
        onOpenChat={() => setChatOpen(true)}
        onLogout={onLogout}
        onClose={() => setMenuOpen(false)}
      />

      <div className="app-main">
        <Topbar
          search={search}
          onSearch={setSearch}
          onOpenMenu={() => setMenuOpen(true)}
          onOpenChat={() => setChatOpen(true)}
          onAddTask={() => setShowForm(true)}
        />

        <main className="content">
          <div className="page-head">
            <div>
              <h1>{department ?? 'Minhas tarefas'}</h1>
              <p className="muted small">
                {tasks.length} {tasks.length === 1 ? 'tarefa' : 'tarefas'}
                {filtered ? ' com os filtros atuais' : ''}
              </p>
            </div>
            <div className="row wrap">
              <select
                className="small"
                aria-label="Filtrar por prioridade"
                value={priority ?? ''}
                onChange={(e) => setPriority((e.target.value || undefined) as TaskPriority)}
              >
                <option value="">Todas as prioridades</option>
                {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <TaskList
            tasks={tasks}
            total={tasks.length}
            isLoading={tasksQuery.isPending}
            error={tasksQuery.error}
            onRetry={() => tasksQuery.refetch()}
            filtered={filtered}
            onAssist={setAssistedTask}
            onCreate={() => setShowForm(true)}
            onClearFilters={clearFilters}
          />
        </main>
      </div>

      <ChatPanel
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        onTaskCreated={() => invalidateTasks()}
      />

      {showForm && (
        <TaskForm onClose={() => setShowForm(false)} defaultDepartment={department ?? ''} />
      )}

      {assistedTask && (
        <TaskAssistantPanel task={assistedTask} onClose={() => setAssistedTask(null)} />
      )}
    </div>
  )
}
