import { useEffect, type ReactNode } from 'react'

interface SheetProps {
  label: string
  onClose: () => void
  children: ReactNode
}

/** Side panel that slides in from the right. Closes with Esc or a click outside. */
export default function Sheet({ label, onClose, children }: SheetProps) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="sheet" role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </aside>
    </>
  )
}
