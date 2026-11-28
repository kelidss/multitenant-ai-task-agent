import { useQuery } from '@tanstack/react-query'
import { getTaskAssistance } from '../api/tasks'
import type { Task } from '../types'

/**
 * AI evaluation of a task. The key includes `updated_at`, so reopening the
 * panel for an unchanged task reuses the result (no new LLM call), while an
 * edited task gets a fresh evaluation. `refetch()` = "Gerar novamente".
 */
export function useTaskAssistance(task: Task) {
  return useQuery({
    queryKey: ['assistance', task.id, task.updated_at],
    queryFn: () => getTaskAssistance(task.id),
    staleTime: Infinity,
    // LLM calls are slow and may cost money: never retry automatically.
    retry: false,
  })
}
