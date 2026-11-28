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
        <header className="row between">
          <h2>Ajuda da IA: {task.title}</h2>
          <button className="secondary" onClick={onClose}>
            Fechar
          </button>
        </header>

        {isFetching ? (
          <p className="muted">A IA está analisando a tarefa... isso pode levar alguns segundos.</p>
        ) : error ? (
          <div className="stack">
            <p className="error" role="alert">
              {errorMessage(error)}
            </p>
            <button onClick={regenerate}>Tentar novamente</button>
          </div>
        ) : data ? (
          <>
            <p>{data.summary}</p>

            <div className="row wrap">
              <span className="badge">Complexidade: {COMPLEXITY_LABELS[data.complexity]}</span>
              <span className="badge">Estimativa: {data.estimated_hours} h</span>
              <span className={`badge priority-${data.suggested_priority}`}>
                Prioridade sugerida: {PRIORITY_LABELS[data.suggested_priority]}
              </span>
            </div>
            <p className="small">
              <strong>
                {data.suggested_priority === task.priority
                  ? 'Prioridade atual mantida: '
                  : `Atual: ${PRIORITY_LABELS[task.priority]}. `}
              </strong>
              {data.priority_reason}
            </p>

            <h3>Passos</h3>
            <ol className="steps">
              {data.steps.map((step, index) => (
                <li key={index}>
                  <label className={doneSteps.has(index) ? 'done' : undefined}>
                    <input
                      type="checkbox"
                      checked={doneSteps.has(index)}
                      onChange={() => toggleStep(index)}
                    />{' '}
                    {step}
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

            <div className="row">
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
