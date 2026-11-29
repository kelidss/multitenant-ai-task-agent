import { useState, type FormEvent } from 'react'
import { useCreateTask } from '../hooks/useTasks'
import Modal from './Modal'
import { useToast } from '../hooks/useToast'
import { errorMessage, PRIORITY_LABELS } from '../labels'
import type { TaskPriority } from '../types'

const EMPTY_FORM = {
  title: '',
  description: '',
  priority: 'medium' as TaskPriority,
  department: '',
}

interface TaskFormProps {
  onClose: () => void
  /** Pre-filled department (the one selected in the sidebar). */
  defaultDepartment?: string
  /** Existing departments, suggested while typing (avoids "TI" vs "T.I"). */
  departments?: string[]
}

/** Form to create a task. The list refreshes through query invalidation. */
export default function TaskForm({
  onClose,
  defaultDepartment = '',
  departments = [],
}: TaskFormProps) {
  const [form, setForm] = useState({ ...EMPTY_FORM, department: defaultDepartment })
  const createTask = useCreateTask()
  const toast = useToast()

  function update<K extends keyof typeof form>(field: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    createTask.mutate(
      { ...form, description: form.description.trim() || null },
      {
        onSuccess: (task) => {
          toast.success(`Tarefa "${task.title}" criada.`)
          onClose()
        },
      },
    )
  }

  return (
    <Modal label="Nova tarefa" onClose={onClose}>
      <section className="card stack">
        <h2>Nova tarefa</h2>
        <form onSubmit={handleSubmit} className="stack">
          <label className="field">
            Título
            <input
              placeholder="Ex.: Revisar relatório financeiro"
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              autoFocus
              required
            />
          </label>
          <label className="field">
            <span>
              Descrição <span className="muted">(opcional)</span>
            </span>
            <textarea
              placeholder="Detalhes que ajudam a executar a tarefa"
              rows={3}
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
            />
          </label>
          <div className="form-row">
            <label className="field">
              Departamento
              <input
                placeholder="Ex.: Comercial"
                list="new-task-departments"
                autoComplete="off"
                value={form.department}
                onChange={(e) => update('department', e.target.value)}
                required
              />
              <datalist id="new-task-departments">
                {departments.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </label>
            <label className="field">
              Prioridade
              <select
                value={form.priority}
                onChange={(e) => update('priority', e.target.value as TaskPriority)}
              >
                {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {createTask.isError && (
            <p className="alert" role="alert">
              {errorMessage(createTask.error)}
            </p>
          )}

          <div className="row form-actions">
            <button type="button" className="ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" disabled={createTask.isPending}>
              {createTask.isPending ? 'Salvando...' : 'Criar tarefa'}
            </button>
          </div>
        </form>
      </section>
    </Modal>
  )
}
