import { List, SquareKanban } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import ChatPanel from '../components/ChatPanel'
import Sidebar from '../components/Sidebar'
import TaskAssistancePanel from '../components/TaskAssistancePanel'
import TaskBoard from '../components/TaskBoard'
import TaskDetailPanel from '../components/TaskDetailPanel'
import TaskForm from '../components/TaskForm'
import TaskList from '../components/TaskList'
import TaskSummary from '../components/TaskSummary'
import Topbar from '../components/Topbar'
import { countDepartments, sameDepartment } from '../departments'
import { useInvalidateTasks, useTasks } from '../hooks/useTasks'
import { PRIORITY_LABELS } from '../labels'
import type { Task, TaskPriority } from '../types'

interface TasksPageProps {
  onLogout: () => void
}

type View = 'board' | 'list'
type PanelMode = 'details' | 'assist'
const VIEW_KEY = 'tasks-view'

// The chosen view is a per-browser convenience; storage may be unavailable.
function loadView(): View {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'board'
  } catch {
    return 'board'
  }
}

function saveView(view: View) {
  try {
    localStorage.setItem(VIEW_KEY, view)
  } catch {
    // ignore
  }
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
  // Task open in the side panel: its details or the AI help.
  const [opened, setOpened] = useState<{ id: string; mode: PanelMode } | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [view, setView] = useState<View>(loadView)

  const tasksQuery = useTasks({ priority })
  const invalidateTasks = useInvalidateTasks()

  const allTasks = useMemo(() => tasksQuery.data?.items ?? [], [tasksQuery.data])
  const departments = useMemo(() => countDepartments(allTasks), [allTasks])
  const departmentNames = useMemo(() => departments.map((item) => item.name), [departments])
  const tasks = useMemo(() => {
    const term = search.trim().toLowerCase()
    return allTasks.filter(
      (task) =>
        (department === null || sameDepartment(task.department, department)) &&
        (!term || task.title.toLowerCase().includes(term)),
    )
  }, [allTasks, department, search])

  const filtered = Boolean(priority || department || search.trim())

  // Looked up in the loaded list, so the panel shows the latest data after a
  // save. If the task disappears (deleted, filtered out), the panel closes.
  const openedTask = opened ? allTasks.find((task) => task.id === opened.id) : undefined

  function openTask(task: Task, mode: PanelMode) {
    setOpened({ id: task.id, mode })
  }

  const closeTask = useCallback(() => setOpened(null), [])

  function changeView(next: View) {
    setView(next)
    saveView(next)
  }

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
              {filtered && (
                <button className="ghost small" onClick={clearFilters}>
                  Limpar filtros
                </button>
              )}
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
              <div className="segmented" role="group" aria-label="Visualização">
                <button
                  className={view === 'board' ? 'active' : undefined}
                  aria-pressed={view === 'board'}
                  onClick={() => changeView('board')}
                >
                  <SquareKanban size={15} aria-hidden="true" /> Quadro
                </button>
                <button
                  className={view === 'list' ? 'active' : undefined}
                  aria-pressed={view === 'list'}
                  onClick={() => changeView('list')}
                >
                  <List size={15} aria-hidden="true" /> Lista
                </button>
              </div>
            </div>
          </div>

          {!tasksQuery.isPending && !tasksQuery.error && <TaskSummary tasks={tasks} />}

          {view === 'board' ? (
            <TaskBoard
              tasks={tasks}
              isLoading={tasksQuery.isPending}
              error={tasksQuery.error}
              onRetry={() => tasksQuery.refetch()}
              onOpen={(task) => openTask(task, 'details')}
              onAssist={(task) => openTask(task, 'assist')}
              onCreate={() => setShowForm(true)}
            />
          ) : (
            <TaskList
              tasks={tasks}
              isLoading={tasksQuery.isPending}
              error={tasksQuery.error}
              onRetry={() => tasksQuery.refetch()}
              filtered={filtered}
              onOpen={(task) => openTask(task, 'details')}
              onAssist={(task) => openTask(task, 'assist')}
              onCreate={() => setShowForm(true)}
              onClearFilters={clearFilters}
            />
          )}
        </main>
      </div>

      <ChatPanel
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        onTaskCreated={() => invalidateTasks()}
      />

      {showForm && (
        <TaskForm
          onClose={() => setShowForm(false)}
          defaultDepartment={department ?? ''}
          departments={departmentNames}
        />
      )}

      {openedTask && opened?.mode === 'details' && (
        <TaskDetailPanel
          key={openedTask.id}
          task={openedTask}
          departments={departmentNames}
          onClose={closeTask}
          onAssist={() => openTask(openedTask, 'assist')}
        />
      )}
      {openedTask && opened?.mode === 'assist' && (
        <TaskAssistancePanel
          task={openedTask}
          onBack={() => openTask(openedTask, 'details')}
          onClose={closeTask}
        />
      )}
    </div>
  )
}
