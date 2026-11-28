import { PRIORITY_LABELS, STATUS_LABELS } from '../labels'
import type { TaskFilters, TaskPriority, TaskStatus } from '../types'

interface TaskFilterBarProps {
  filters: TaskFilters
  onChange: (filters: TaskFilters) => void
}

/** Status/priority filters, sent to the API as query params. */
export default function TaskFilterBar({ filters, onChange }: TaskFilterBarProps) {
  return (
    <div className="row wrap">
      <label className="row">
        Status
        <select
          value={filters.status ?? ''}
          onChange={(e) =>
            onChange({ ...filters, status: (e.target.value || undefined) as TaskStatus })
          }
        >
          <option value="">Todos</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="row">
        Prioridade
        <select
          value={filters.priority ?? ''}
          onChange={(e) =>
            onChange({
              ...filters,
              priority: (e.target.value || undefined) as TaskPriority,
            })
          }
        >
          <option value="">Todas</option>
          {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
