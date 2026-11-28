import { apiFetch } from './client'
import type { ChatResponse } from '../types'

/** POST /v1/chat: sends a message to the AI agent. */
export async function sendChatMessage(message: string): Promise<ChatResponse> {
  return apiFetch<ChatResponse>('/v1/chat', {
    method: 'POST',
    body: JSON.stringify({ message }),
  })
}
