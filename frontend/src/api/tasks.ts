import { apiFetch } from './client'
import type {
  Task,
  TaskAssistance,
  TaskCreate,
  TaskFilters,
  TaskListResponse,
  TaskUpdate,
} from '../types'

/** GET /v1/tasks with optional status/priority filters. */
export async function listTasks(filters: TaskFilters = {}): Promise<TaskListResponse> {
  const params = new URLSearchParams({ limit: '100' })
  if (filters.status) params.set('status', filters.status)
  if (filters.priority) params.set('priority', filters.priority)
  return apiFetch<TaskListResponse>(`/v1/tasks?${params}`)
}

/** POST /v1/tasks */
export async function createTask(data: TaskCreate): Promise<Task> {
  return apiFetch<Task>('/v1/tasks', { method: 'POST', body: JSON.stringify(data) })
}

/** PATCH /v1/tasks/{id}: only the fields sent are changed. */
export async function updateTask(id: string, data: TaskUpdate): Promise<Task> {
  return apiFetch<Task>(`/v1/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

/** DELETE /v1/tasks/{id} */
export async function deleteTask(id: string): Promise<void> {
  return apiFetch<void>(`/v1/tasks/${id}`, { method: 'DELETE' })
}

/** POST /v1/tasks/{id}/assist: the AI evaluates the task and returns a plan. */
export async function getTaskAssistance(id: string): Promise<TaskAssistance> {
  return apiFetch<TaskAssistance>(`/v1/tasks/${id}/assist`, { method: 'POST' })
}
