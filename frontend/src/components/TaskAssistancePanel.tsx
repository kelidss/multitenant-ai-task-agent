import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  Info,
  RefreshCw,
  TriangleAlert,
} from 'lucide-react'
import { useState } from 'react'
import { useTaskAssistance } from '../hooks/useTaskAssistance'
import { useUpdateTask } from '../hooks/useTasks'
import { useToast } from '../hooks/useToast'
import { COMPLEXITY_LABELS, errorMessage, PRIORITY_LABELS } from '../labels'
import type { Task } from '../types'
import PriorityTag from './PriorityTag'
import Sheet from './Sheet'
import AiMark from './AiMark'

interface TaskAssistancePanelProps {
  task: Task
  onBack: () => void
  onClose: () => void
}

/** Side panel with the AI evaluation of a task and the plan to execute it. */
export default function TaskAssistancePanel({ task, onBack, onClose }: TaskAssistancePanelProps) {
  // The evaluation is keyed by the task as it was when the panel opened, so
  // applying the suggested priority here does not trigger a new LLM call.
  const [snapshot] = useState(task)
  const { data, error, isFetching, refetch } = useTaskAssistance(snapshot)
  const [doneSteps, setDoneSteps] = useState<Set<number>>(new Set())
  const updateTask = useUpdateTask()
  const toast = useToast()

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

  function applyPriority() {
    if (!data) return
    const priority = data.suggested_priority
    updateTask.mutate(
      { id: task.id, data: { priority } },
      {
        onSuccess: () => toast.success(`Prioridade alterada para ${PRIORITY_LABELS[priority]}.`),
        onError: (err) => toast.error(errorMessage(err)),
      },
    )
  }

  const progress = data ? Math.round((doneSteps.size / data.steps.length) * 100) : 0

  return (
    <Sheet label={`Análise da IA: ${task.title}`} onClose={onClose}>
      <header className="sheet-header">
        <button className="ghost small with-icon" onClick={onBack}>
          <ArrowLeft size={16} aria-hidden="true" /> Detalhes
        </button>
        <button className="ghost small with-icon" disabled={isFetching} onClick={regenerate}>
          <RefreshCw size={15} aria-hidden="true" /> Gerar novamente
        </button>
      </header>

      <div className="sheet-body analysis">
        <div className="analysis-head">
          <span className="analysis-label">
            <AiMark size="sm" /> Análise da IA
          </span>
          <h2 className="sheet-title">{task.title}</h2>
        </div>

        {isFetching ? (
          <div className="analysis-loading" aria-busy="true">
            <p className="muted small with-icon">
              <span className="ai-thinking">
                <AiMark size="sm" />
              </span>
              Analisando a tarefa. Isso pode levar alguns segundos.
            </p>
            <span className="skeleton" style={{ width: '95%' }} />
            <span className="skeleton" style={{ width: '70%' }} />
            <span className="skeleton metrics-skeleton" />
            <span className="skeleton" style={{ width: '50%' }} />
            <span className="skeleton" style={{ width: '85%' }} />
            <span className="skeleton" style={{ width: '80%' }} />
          </div>
        ) : error ? (
          <div className="empty-state" role="alert">
            <span className="empty-icon" aria-hidden="true">
              <TriangleAlert size={22} />
            </span>
            <strong>Não foi possível gerar a análise</strong>
            <p className="muted small">{errorMessage(error)}</p>
            <button onClick={regenerate}>Tentar novamente</button>
          </div>
        ) : data ? (
          <>
            <p className="analysis-summary">{data.summary}</p>

            <dl className="metrics">
              <div>
                <dt>Complexidade</dt>
                <dd>{COMPLEXITY_LABELS[data.complexity]}</dd>
              </div>
              <div>
                <dt>Estimativa</dt>
                <dd>{data.estimated_hours} h</dd>
              </div>
              <div>
                <dt>Prioridade sugerida</dt>
                <dd>
                  <PriorityTag priority={data.suggested_priority} />
                </dd>
              </div>
            </dl>

            <section className="recommendation">
              <div className="recommendation-title">
                {data.suggested_priority === task.priority ? (
                  <>
                    <Check size={16} aria-hidden="true" /> Prioridade atual adequada
                  </>
                ) : (
                  <>
                    Mudar de {PRIORITY_LABELS[task.priority]}
                    <ArrowRight size={15} aria-hidden="true" />
                    {PRIORITY_LABELS[data.suggested_priority]}
                  </>
                )}
              </div>
              <p>{data.priority_reason}</p>
              {data.suggested_priority !== task.priority && (
                <button
                  className="secondary small"
                  disabled={updateTask.isPending}
                  onClick={applyPriority}
                >
                  Aplicar prioridade sugerida
                </button>
              )}
            </section>

            <section className="analysis-section">
              <header className="row between">
                <h3>Plano de execução</h3>
                <span className="muted small">
                  {doneSteps.size} de {data.steps.length}
                </span>
              </header>
              <div className="progress" aria-hidden="true">
                <span style={{ width: `${progress}%` }} />
              </div>
              <ol className="plan">
                {data.steps.map((step, index) => (
                  <li key={index}>
                    <label className={doneSteps.has(index) ? 'done' : undefined}>
                      <input
                        type="checkbox"
                        checked={doneSteps.has(index)}
                        onChange={() => toggleStep(index)}
                      />
                      <span className="plan-number" aria-hidden="true">
                        {doneSteps.has(index) ? <Check size={13} /> : index + 1}
                      </span>
                      <span>{step}</span>
                    </label>
                  </li>
                ))}
              </ol>
            </section>

            {data.risks.length > 0 && (
              <section className="analysis-section">
                <h3>Riscos e pontos de atenção</h3>
                <ul className="notes">
                  {data.risks.map((risk, index) => (
                    <li key={index}>
                      <TriangleAlert size={15} className="note-icon risk" aria-hidden="true" />
                      <span>{risk}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {data.clarifying_questions.length > 0 && (
              <section className="analysis-section">
                <h3>Perguntas em aberto</h3>
                <ul className="notes">
                  {data.clarifying_questions.map((question, index) => (
                    <li key={index}>
                      <CircleHelp size={15} className="note-icon question" aria-hidden="true" />
                      <span>{question}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <p className="disclaimer">
              <Info size={14} aria-hidden="true" />
              Gerado por IA a partir dos dados da tarefa. Revise antes de seguir o plano.
            </p>
          </>
        ) : null}
      </div>
    </Sheet>
  )
}
