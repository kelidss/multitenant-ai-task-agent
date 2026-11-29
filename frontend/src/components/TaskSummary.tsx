import { ListTodo } from 'lucide-react'
import type { Task } from '../types'
import { PriorityIcon } from './PriorityTag'
import StatusIcon from './StatusIcon'

/** Overview of the tasks being shown: totals, progress and urgent work. */
export default function TaskSummary({ tasks }: { tasks: Task[] }) {
  const total = tasks.length
  const inProgress = tasks.filter((task) => task.status === 'in_progress').length
  const completed = tasks.filter((task) => task.status === 'completed').length
  const urgentOpen = tasks.filter(
    (task) => task.priority === 'urgent' && task.status !== 'completed',
  ).length
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100)

  return (
    <section className="summary" aria-label="Resumo das tarefas">
      <div className="summary-item">
        <span className="summary-label">
          <ListTodo size={14} aria-hidden="true" /> Total
        </span>
        <strong className="summary-value">{total}</strong>
        <span className="summary-hint">tarefas no filtro atual</span>
      </div>

      <div className="summary-item">
        <span className="summary-label">
          <StatusIcon status="in_progress" /> Em andamento
        </span>
        <strong className="summary-value">{inProgress}</strong>
        <span className="summary-hint">sendo executadas agora</span>
      </div>

      <div className="summary-item">
        <span className="summary-label">
          <StatusIcon status="completed" /> Concluídas
        </span>
        <strong className="summary-value">
          {completed}
          <span className="summary-percent">{progress}%</span>
        </strong>
        <div
          className="progress"
          role="progressbar"
          aria-label="Progresso"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className={`summary-item${urgentOpen > 0 ? ' attention' : ''}`}>
        <span className="summary-label">
          <PriorityIcon priority="urgent" /> Urgentes
        </span>
        <strong className="summary-value">{urgentOpen}</strong>
        <span className="summary-hint">
          {urgentOpen === 0 ? 'nada urgente em aberto' : 'ainda em aberto'}
        </span>
      </div>
    </section>
  )
}
