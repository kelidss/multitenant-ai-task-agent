import { PRIORITY_LABELS, STATUS_LABELS } from '../labels'
import type { TaskFilters, TaskPriority, TaskStatus } from '../types'

interface TaskFilterBarProps {
  filters: TaskFilters
  onChange: (filters: TaskFilters) => void
}

const STATUS_OPTIONS: [TaskStatus | undefined, string][] = [
  [undefined, 'Todas'],
  ...(Object.entries(STATUS_LABELS) as [TaskStatus, string][]),
]

/** Status/priority filters, sent to the API as query params. */
export default function TaskFilterBar({ filters, onChange }: TaskFilterBarProps) {
  return (
    <div className="row wrap between filter-bar">
      <div className="segmented" role="group" aria-label="Filtrar por status">
        {STATUS_OPTIONS.map(([value, label]) => (
          <button
            key={label}
            type="button"
            className={filters.status === value ? 'active' : undefined}
            aria-pressed={filters.status === value}
            onClick={() => onChange({ ...filters, status: value })}
          >
            {label}
          </button>
        ))}
      </div>

      <select
        className="small"
        aria-label="Filtrar por prioridade"
        value={filters.priority ?? ''}
        onChange={(e) =>
          onChange({
            ...filters,
            priority: (e.target.value || undefined) as TaskPriority | undefined,
          })
        }
      >
        <option value="">Todas as prioridades</option>
        {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </div>
  )
}
