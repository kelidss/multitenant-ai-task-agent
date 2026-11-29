import { Sparkles, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTaskAssistance } from '../hooks/useTaskAssistance'
import { COMPLEXITY_LABELS, errorMessage, PRIORITY_LABELS } from '../labels'
import type { Task } from '../types'

interface TaskAssistantPanelProps {
  task: Task
  onClose: () => void
}

/** Modal with the AI evaluation of a task and the plan to execute it. */
export default function TaskAssistantPanel({ task, onClose }: TaskAssistantPanelProps) {
  const { data, error, isFetching, refetch } = useTaskAssistance(task)
  const [doneSteps, setDoneSteps] = useState<Set<number>>(new Set())

  // Close with Esc
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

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
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="card modal stack"
        role="dialog"
        aria-modal="true"
        aria-label={`Ajuda da IA: ${task.title}`}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="row between modal-header">
          <div className="row">
            <span className="avatar ai" aria-hidden="true">
              <Sparkles size={16} />
            </span>
            <div>
              <h2>Ajuda da IA</h2>
              <p className="muted small">{task.title}</p>
            </div>
          </div>
          <button className="ghost small" aria-label="Fechar" onClick={onClose}>
            <X size={18} />
          </button>
        </header>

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
                <span className={`badge priority-${data.suggested_priority}`}>
                  {PRIORITY_LABELS[data.suggested_priority]}
                </span>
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

            <div className="row form-actions">
              <button className="secondary" onClick={regenerate}>
                Gerar novamente
              </button>
            </div>
          </>
        ) : null}
      </section>
    </div>
  )
}
