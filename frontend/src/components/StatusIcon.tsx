import type { TaskStatus } from '../types'

/**
 * Status glyph: empty circle (pending), half-filled circle (in progress) and
 * filled circle with a check (completed). The color comes from CSS.
 */
export default function StatusIcon({ status, size = 14 }: { status: TaskStatus; size?: number }) {
  return (
    <svg
      className={`status-icon status-${status}`}
      width={size}
      height={size}
      viewBox="0 0 14 14"
      aria-hidden="true"
    >
      {status === 'completed' ? (
        <>
          <circle cx="7" cy="7" r="6.5" fill="currentColor" />
          <path
            d="M4.2 7.2 6.1 9l3.7-3.9"
            fill="none"
            stroke="var(--surface)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <circle cx="7" cy="7" r="5.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
          {status === 'in_progress' && <path d="M7 3.5a3.5 3.5 0 0 1 0 7z" fill="currentColor" />}
        </>
      )}
    </svg>
  )
}
