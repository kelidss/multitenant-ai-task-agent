import { Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { departmentColor } from '../departments'
import { useDeleteTask, useUpdateTask } from '../hooks/useTasks'
import { useToast } from '../hooks/useToast'
import { errorMessage, formatDateTime, PRIORITY_LABELS, STATUS_LABELS } from '../labels'
import type { Task, TaskPriority, TaskStatus, TaskUpdate } from '../types'
import { PriorityIcon } from './PriorityTag'
import Sheet from './Sheet'
import StatusIcon from './StatusIcon'
import AiMark from './AiMark'

interface TaskDetailPanelProps {
  task: Task
  onClose: () => void
  onAssist: () => void
  /** Existing departments, suggested while typing. */
  departments?: string[]
}

/** Side panel with every field of a task, editable, plus delete and AI help. */
export default function TaskDetailPanel({
  task,
  onClose,
  onAssist,
  departments = [],
}: TaskDetailPanelProps) {
  const [form, setForm] = useState({
    title: task.title,
    description: task.description ?? '',
    status: task.status,
    priority: task.priority,
    department: task.department,
  })
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const updateTask = useUpdateTask()
  const deleteTask = useDeleteTask()
  const toast = useToast()

  function update<K extends keyof typeof form>(field: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  // Only the fields that changed are sent (PATCH).
  const changes: TaskUpdate = {}
  if (form.title.trim() !== task.title) changes.title = form.title.trim()
  if ((form.description.trim() || null) !== task.description) {
    changes.description = form.description.trim() || null
  }
  if (form.status !== task.status) changes.status = form.status
  if (form.priority !== task.priority) changes.priority = form.priority
  if (form.department.trim() !== task.department) changes.department = form.department.trim()
  const dirty = Object.keys(changes).length > 0

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!dirty) return
    updateTask.mutate(
      { id: task.id, data: changes },
      { onSuccess: () => toast.success('Alterações salvas.') },
    )
  }

  function handleDelete() {
    deleteTask.mutate(task.id, {
      onSuccess: () => {
        toast.success(`Tarefa "${task.title}" excluída.`)
        onClose()
      },
      onError: (err) => toast.error(errorMessage(err)),
    })
  }

  return (
    <Sheet label={`Tarefa: ${task.title}`} onClose={onClose}>
      <header className="sheet-header">
        <span className="sheet-crumb">
          <span className="dot" style={{ background: departmentColor(task.department) }} />
          {task.department}
        </span>
        <button className="ghost icon-button" aria-label="Fechar" onClick={onClose}>
          <X size={18} />
        </button>
      </header>

      <form
        className="sheet-body stack"
        onSubmit={handleSubmit}
        onKeyDown={(event) => {
          // Ctrl+Enter (Cmd+Enter on Mac) saves from any field.
          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault()
            event.currentTarget.requestSubmit()
          }
        }}
      >
        <textarea
          className="title-input"
          aria-label="Título"
          rows={1}
          value={form.title}
          onChange={(e) => update('title', e.target.value)}
          required
        />

        <dl className="properties">
          <dt>Status</dt>
          <dd>
            <StatusIcon status={form.status} />
            <select
              aria-label="Status"
              value={form.status}
              onChange={(e) => update('status', e.target.value as TaskStatus)}
            >
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </dd>

          <dt>Prioridade</dt>
          <dd>
            <PriorityIcon priority={form.priority} />
            <select
              aria-label="Prioridade"
              value={form.priority}
              onChange={(e) => update('priority', e.target.value as TaskPriority)}
            >
              {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </dd>

          <dt>Departamento</dt>
          <dd>
            <input
              aria-label="Departamento"
              list="detail-departments"
              autoComplete="off"
              value={form.department}
              onChange={(e) => update('department', e.target.value)}
              required
            />
            <datalist id="detail-departments">
              {departments.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </dd>

          <dt>Criada em</dt>
          <dd className="muted">{formatDateTime(task.created_at)}</dd>

          <dt>Atualizada em</dt>
          <dd className="muted">{formatDateTime(task.updated_at)}</dd>
        </dl>

        <label className="field">
          Descrição
          <textarea
            rows={6}
            placeholder="Adicione detalhes que ajudam a executar a tarefa"
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
          />
        </label>

{updateTask.isError && (
          <p className="alert" role="alert">
            {errorMessage(updateTask.error)}
          </p>
        )}

        <footer className="sheet-footer">
          {confirmingDelete ? (
            <div className="row wrap confirm-delete grow" role="group">
              <span className="small grow">Excluir esta tarefa?</span>
              <button
                type="button"
                className="ghost small"
                disabled={deleteTask.isPending}
                onClick={() => setConfirmingDelete(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="danger small"
                disabled={deleteTask.isPending}
                onClick={handleDelete}
              >
                {deleteTask.isPending ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="ghost icon-button delete-button"
                aria-label="Excluir tarefa"
                title="Excluir tarefa"
                onClick={() => setConfirmingDelete(true)}
              >
                <Trash2 size={17} />
              </button>
              <div className="row footer-actions">
                <button type="button" className="secondary with-icon" onClick={onAssist}>
                  <AiMark size="xs" /> Analisar com IA
                </button>
                <button
                  type="submit"
                  title="Salvar (Ctrl+Enter)"
                  disabled={!dirty || updateTask.isPending}
                >
                  {updateTask.isPending ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </>
          )}
        </footer>
      </form>
    </Sheet>
  )
}
