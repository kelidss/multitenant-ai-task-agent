import { useQuery } from '@tanstack/react-query'
import { getMe } from '../api/auth'

/** The logged-in user. It only changes on login, so it never goes stale. */
export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: getMe,
    staleTime: Infinity,
  })
}
