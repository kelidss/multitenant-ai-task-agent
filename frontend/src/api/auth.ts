import { apiFetch, tokenStorage } from './client'
import type { TokenResponse } from '../types'

/**
 * POST /v1/auth/login. The API uses the OAuth2 password flow, so the body is
 * form data with the email in the `username` field.
 */
export async function login(email: string, password: string): Promise<void> {
  const { access_token } = await apiFetch<TokenResponse>('/v1/auth/login', {
    method: 'POST',
    body: new URLSearchParams({ username: email, password }),
  })
  tokenStorage.set(access_token)
}

export function logout(): void {
  tokenStorage.clear()
}

export function isAuthenticated(): boolean {
  return tokenStorage.get() !== null
}
