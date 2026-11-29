import { ArrowLeft, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { useTaskAssistance } from '../hooks/useTaskAssistance'
import { COMPLEXITY_LABELS, errorMessage, PRIORITY_LABELS } from '../labels'
import type { Task } from '../types'
import PriorityTag from './PriorityTag'
import Sheet from './Sheet'

interface TaskAssistancePanelProps {
  task: Task
  onBack: () => void
  onClose: () => void
}

/** Side panel with the AI evaluation of a task and the plan to execute it. */
export default function TaskAssistancePanel({ task, onBack, onClose }: TaskAssistancePanelProps) {
  const { data, error, isFetching, refetch } = useTaskAssistance(task)
  const [doneSteps, setDoneSteps] = useState<Set<number>>(new Set())

  function regenerate() {
    setDoneSteps(new Set())
    refetch()
  }

  function toggleStep(index: number) {
    setDoneSteps((current) => {
      const next = new Set(current)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  return (
    <Sheet label={`Ajuda da IA: ${task.title}`} onClose={onClose}>
      <header className="sheet-header">
        <button className="ghost small with-icon" onClick={onBack}>
          <ArrowLeft size={16} aria-hidden="true" /> Detalhes
        </button>
        <button
          className="ghost small with-icon"
          disabled={isFetching}
          onClick={regenerate}
        >
          <RefreshCw size={15} aria-hidden="true" /> Gerar novamente
        </button>
      </header>

      <div className="sheet-body stack">
        <div>
          <span className="eyebrow">Ajuda da IA</span>
          <h2 className="sheet-title">{task.title}</h2>
        </div>

    {isFetching ? (
      <div className="stack" aria-busy="true">
        <p className="muted small">
          A IA está analisando a tarefa... isso pode levar alguns segundos.
        </p>
        <span className="skeleton" style={{ width: '90%' }} />
        <span className="skeleton" style={{ width: '70%' }} />
        <div className="stats">
          {[0, 1, 2].map((index) => (
            <span key={index} className="skeleton stat-skeleton" />
          ))}
        </div>
        <span className="skeleton" style={{ width: '60%' }} />
        <span className="skeleton" style={{ width: '75%' }} />
      </div>
    ) : error ? (
      <div className="stack">
        <p className="alert" role="alert">
          {errorMessage(error)}
        </p>
        <div className="row form-actions">
          <button onClick={regenerate}>Tentar novamente</button>
        </div>
      </div>
    ) : data ? (
      <>
        <p>{data.summary}</p>

        <div className="stats">
          <div className="stat">
            <span className="stat-label">Complexidade</span>
            <strong>{COMPLEXITY_LABELS[data.complexity]}</strong>
          </div>
          <div className="stat">
            <span className="stat-label">Estimativa</span>
            <strong>{data.estimated_hours} h</strong>
          </div>
          <div className="stat">
            <span className="stat-label">Prioridade sugerida</span>
            <PriorityTag priority={data.suggested_priority} />
          </div>
        </div>

        <p className="note small">
          <strong>
            {data.suggested_priority === task.priority
              ? 'Prioridade atual mantida. '
              : `Hoje está como ${PRIORITY_LABELS[task.priority]}. `}
          </strong>
          {data.priority_reason}
        </p>

        <div className="row between">
          <h3>Passos</h3>
          <span className="muted small">
            {doneSteps.size}/{data.steps.length} concluídos
          </span>
        </div>
        <ol className="steps">
          {data.steps.map((step, index) => (
            <li key={index}>
              <label className={doneSteps.has(index) ? 'done' : undefined}>
                <input
                  type="checkbox"
                  checked={doneSteps.has(index)}
                  onChange={() => toggleStep(index)}
                />
                <span>{step}</span>
              </label>
            </li>
          ))}
        </ol>

        {data.risks.length > 0 && (
          <>
            <h3>Riscos e pontos de atenção</h3>
            <ul>
              {data.risks.map((risk, index) => (
                <li key={index}>{risk}</li>
              ))}
            </ul>
          </>
        )}

        {data.clarifying_questions.length > 0 && (
          <>
            <h3>Perguntas para esclarecer</h3>
            <ul>
              {data.clarifying_questions.map((question, index) => (
                <li key={index}>{question}</li>
              ))}
            </ul>
          </>
        )}

      </>
    ) : null}
      </div>
    </Sheet>
  )
}
