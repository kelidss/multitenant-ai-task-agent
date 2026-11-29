import { Calendar, Check, ListChecks, MessageSquareText, SquareKanban } from 'lucide-react'
import { departmentColor } from '../departments'
import { STATUS_LABELS } from '../labels'
import type { TaskPriority, TaskStatus } from '../types'
import PriorityTag from './PriorityTag'
import StatusIcon from './StatusIcon'
import AiMark from './AiMark'

interface PreviewCard {
  title: string
  priority: TaskPriority
  department: string
}

// Static sample data: only illustrates the product on the login page.
const COLUMNS: [TaskStatus, PreviewCard[]][] = [
  [
    'pending',
    [
      { title: 'Pagar fornecedores da semana', priority: 'urgent', department: 'Financeiro' },
      { title: 'Revisar contrato de licenças', priority: 'medium', department: 'TI' },
    ],
  ],
  [
    'in_progress',
    [
      { title: 'Proposta para o cliente Acme', priority: 'high', department: 'Comercial' },
      { title: 'Conciliar extratos de outubro', priority: 'medium', department: 'Financeiro' },
    ],
  ],
  ['completed', [{ title: 'Enviar nota fiscal de setembro', priority: 'low', department: 'Financeiro' }]],
]

const FEATURES = [
  { icon: MessageSquareText, text: 'Crie tarefas conversando com o assistente', ai: true },
  { icon: ListChecks, text: 'Receba estimativa, passos e riscos de cada tarefa', ai: true },
  { icon: SquareKanban, text: 'Acompanhe tudo num quadro por status', ai: false },
]

/** Product preview shown next to the login form (decorative). */
export default function LoginPreview() {
  return (
    <section className="login-showcase" aria-hidden="true">
      <div className="showcase-content">
        <div className="showcase-intro">
          <h2>Planeje, acompanhe e conclua suas tarefas com um assistente de IA ao lado.</h2>
          <ul className="showcase-features">
            {FEATURES.map(({ icon: Icon, text, ai }) => (
              <li key={text}>
                {ai ? <AiMark size="xs" /> : <Icon size={16} />}
                {text}
              </li>
            ))}
          </ul>
        </div>

        <div className="preview">
          <div className="preview-window">
            <div className="preview-head">
              <strong>Minhas tarefas</strong>
              <span>5 tarefas</span>
            </div>
            <div className="preview-board">
              {COLUMNS.map(([status, cards]) => (
                <div key={status} className={`preview-column status-${status}`}>
                  <span className="preview-column-title">
                    <StatusIcon status={status} size={12} />
                    {STATUS_LABELS[status]}
                    <span className="preview-count">{cards.length}</span>
                  </span>
                  {cards.map((card) => (
                    <div
                      key={card.title}
                      className={`preview-card${card.priority === 'urgent' ? ' urgent' : ''}${
                        status === 'completed' ? ' completed' : ''
                      }`}
                    >
                      <PriorityTag priority={card.priority} />
                      <span className="preview-card-title">{card.title}</span>
                      <span className="preview-card-meta">
                        <span>
                          <span
                            className="dot"
                            style={{ background: departmentColor(card.department) }}
                          />
                          {card.department}
                        </span>
                        <Calendar size={11} />
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="preview-analysis">
            <span className="analysis-label">
              <AiMark size="xs" /> Análise da IA
            </span>
            <div className="preview-metrics">
              <span>
                <small>Complexidade</small>Média
              </span>
              <span>
                <small>Estimativa</small>4 h
              </span>
            </div>
            <ul>
              <li className="done">
                <span className="plan-number">
                  <Check size={11} />
                </span>
                Levantar boletos que vencem até sexta
              </li>
              <li>
                <span className="plan-number">2</span>
                Priorizar fornecedores críticos
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
