// HTTP client.
// Wraps fetch(): adds the base URL, the JSON headers and the JWT token,
// and throws an ApiError for non-2xx responses.

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
const TOKEN_KEY = 'access_token'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const tokenStorage = {
  get: (): string | null => localStorage.getItem(TOKEN_KEY),
  set: (token: string): void => localStorage.setItem(TOKEN_KEY, token),
  clear: (): void => localStorage.removeItem(TOKEN_KEY),
}

// Called when an authenticated request gets 401 (expired/invalid token),
// so the app can log the user out from a single place.
let unauthorizedHandler: (() => void) | null = null

export function onUnauthorized(handler: (() => void) | null): void {
  unauthorizedHandler = handler
}

interface ValidationIssue {
  loc?: (string | number)[]
  msg?: string
}

// FastAPI returns `detail` as a string (HTTPException) or as a list of
// validation issues (422). Turn both into a readable message.
function errorDetail(body: unknown, fallback: string): string {
  const detail = (body as { detail?: unknown } | null)?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail
      .map((issue: ValidationIssue) => {
        const field = issue.loc?.filter((part) => part !== 'body').join('.')
        return field ? `${field}: ${issue.msg}` : issue.msg
      })
      .join('; ')
  }
  return fallback
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  const token = tokenStorage.get()

  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (options.body && !(options.body instanceof URLSearchParams)) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_URL}${path}`, { ...options, headers })

  if (!response.ok) {
    if (response.status === 401 && token) unauthorizedHandler?.()
    const body = await response.json().catch(() => null)
    throw new ApiError(response.status, errorDetail(body, response.statusText))
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}
