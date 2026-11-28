import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './api/client'

// Shared React Query client.
// - Client errors (4xx) are not retried: repeating them gives the same result.
// - AI calls set their own options (see hooks/useTaskAssistance.ts).
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status < 500) return false
        return failureCount < 2
      },
      refetchOnWindowFocus: false,
    },
    mutations: { retry: false },
  },
})
