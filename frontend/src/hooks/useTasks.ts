import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createTask, deleteTask, listTasks, updateTask } from '../api/tasks'
import type { TaskCreate, TaskFilters, TaskListResponse, TaskUpdate } from '../types'

// All task queries share this prefix, so one invalidation refreshes every
// filtered list (e.g. after the AI chat creates a task).
export const TASKS_KEY = ['tasks'] as const

export function useTasks(filters: TaskFilters) {
  return useQuery({
    queryKey: [...TASKS_KEY, filters],
    queryFn: () => listTasks(filters),
  })
}

export function useInvalidateTasks() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: TASKS_KEY })
}

export function useCreateTask() {
  const invalidate = useInvalidateTasks()
  return useMutation({
    mutationFn: (data: TaskCreate) => createTask(data),
    onSuccess: invalidate,
  })
}

/**
 * Optimistic update: the cached lists change right away (a card dropped on
 * another column moves instantly) and are restored if the API call fails.
 */
export function useUpdateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: TaskUpdate }) => updateTask(id, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: TASKS_KEY })
      const previous = queryClient.getQueriesData<TaskListResponse>({ queryKey: TASKS_KEY })
      queryClient.setQueriesData<TaskListResponse>({ queryKey: TASKS_KEY }, (old) =>
        old && {
          ...old,
          items: old.items.map((task) => (task.id === id ? { ...task, ...data } : task)),
        },
      )
      return { previous }
    },
    onError: (_error, _variables, context) => {
      context?.previous.forEach(([key, data]) => queryClient.setQueryData(key, data))
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: TASKS_KEY }),
  })
}

export function useDeleteTask() {
  const invalidate = useInvalidateTasks()
  return useMutation({
    mutationFn: (id: string) => deleteTask(id),
    onSuccess: invalidate,
  })
}
