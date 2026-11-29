import { CircleAlert, CircleCheck, X } from 'lucide-react'
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import AiMark from './AiMark'
import { ToastContext, type ToastApi, type ToastKind } from '../hooks/useToast'

interface Toast {
  id: number
  kind: ToastKind
  message: string
}

const DURATION_MS = 3500

/** Keeps the list of visible toasts and removes each one after a few seconds. */
export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(0)

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const show = useCallback(
    (kind: ToastKind, message: string) => {
      const id = nextId.current++
      setToasts((current) => [...current, { id, kind, message }])
      setTimeout(() => dismiss(id), DURATION_MS)
    },
    [dismiss],
  )

  const api = useMemo<ToastApi>(
    () => ({
      success: (message) => show('success', message),
      error: (message) => show('error', message),
      ai: (message) => show('ai', message),
    }),
    [show],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.kind}`}>
            <span className="toast-icon" aria-hidden="true">
              {toast.kind === 'ai' ? (
                <AiMark size="sm" />
              ) : toast.kind === 'success' ? (
                <CircleCheck size={18} />
              ) : (
                <CircleAlert size={18} />
              )}
            </span>
            <span className="grow">{toast.message}</span>
            <button
              className="ghost small"
              aria-label="Fechar aviso"
              onClick={() => dismiss(toast.id)}
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
