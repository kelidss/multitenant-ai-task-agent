import { PRIORITY_LABELS } from '../labels'
import type { TaskPriority } from '../types'

const FILLED_BARS: Record<Exclude<TaskPriority, 'urgent'>, number> = {
  low: 1,
  medium: 2,
  high: 3,
}

/** Priority glyph: 1-3 signal bars, or a red "!" square for urgent. */
export function PriorityIcon({ priority }: { priority: TaskPriority }) {
  if (priority === 'urgent') {
    return (
      <svg className="priority-icon urgent" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <rect x="0.5" y="0.5" width="13" height="13" rx="3.5" fill="currentColor" />
        <path d="M7 3.6v4.2" stroke="var(--surface)" strokeWidth="1.7" strokeLinecap="round" />
        <circle cx="7" cy="10.2" r="1" fill="var(--surface)" />
      </svg>
    )
  }
  const filled = FILLED_BARS[priority]
  return (
    <svg className="priority-icon" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <rect
          key={index}
          x={1 + index * 4.5}
          y={9 - index * 3}
          width="3"
          height={4 + index * 3}
          rx="1"
          fill="currentColor"
          opacity={index < filled ? 1 : 0.25}
        />
      ))}
    </svg>
  )
}

/** Icon + label, e.g. "▂▄▆ Alta". */
export default function PriorityTag({ priority }: { priority: TaskPriority }) {
  return (
    <span className={`priority-tag priority-tag-${priority}`}>
      <PriorityIcon priority={priority} />
      {PRIORITY_LABELS[priority]}
    </span>
  )
}
