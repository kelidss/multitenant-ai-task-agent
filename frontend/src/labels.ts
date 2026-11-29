import { ApiError } from './api/client'
import type { TaskAssistance, TaskPriority, TaskStatus } from './types'

// Portuguese labels for the API's enum values.

export const STATUS_LABELS: Record<TaskStatus, string> = {
  pending: 'Pendente',
  in_progress: 'Em andamento',
  completed: 'Concluída',
}

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
  urgent: 'Urgente',
}

export const COMPLEXITY_LABELS: Record<TaskAssistance['complexity'], string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
}

/** "Ana Souza" -> "AS". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return (first + last).toUpperCase()
}

const DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' })

/** Short date for the task list, e.g. "28 de nov.". */
export function formatDate(iso: string): string {
  return DATE_FORMAT.format(new Date(iso))
}

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** Full date and time, e.g. "28 de nov. de 2026, 14:05". */
export function formatDateTime(iso: string): string {
  return DATE_TIME_FORMAT.format(new Date(iso))
}

/** Friendly message for an error thrown by the API client. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 401:
        return 'Sua sessão expirou. Entre novamente.'
      case 404:
        return 'Tarefa não encontrada.'
      case 422:
        return `Dados inválidos: ${error.message}`
      case 502:
        return 'A IA respondeu de forma inesperada. Tente novamente.'
      case 503:
        return 'A IA está indisponível no momento. Tente novamente em instantes.'
      case 504:
        return 'A IA demorou demais para responder. Tente novamente.'
      default:
        return error.message
    }
  }
  if (error instanceof TypeError) return 'Não foi possível conectar à API.'
  return 'Erro inesperado.'
}
