import { createContext, useContext } from 'react'

export type ToastKind = 'success' | 'error' | 'ai'

export interface ToastApi {
  success: (message: string) => void
  error: (message: string) => void
  /** Success caused by the AI assistant (shows the AI symbol). */
  ai: (message: string) => void
}

export const ToastContext = createContext<ToastApi | null>(null)

/** Short notifications at the corner of the screen (see ToastProvider). */
export function useToast(): ToastApi {
  const toast = useContext(ToastContext)
  if (!toast) throw new Error('useToast must be used inside <ToastProvider>')
  return toast
}
