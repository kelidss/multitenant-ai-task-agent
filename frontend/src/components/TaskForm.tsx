import { useState, type FormEvent } from 'react'
import { useCreateTask } from '../hooks/useTasks'
import { errorMessage, PRIORITY_LABELS } from '../labels'
import type { TaskPriority } from '../types'

const EMPTY_FORM = {
  title: '',
  description: '',
  priority: 'medium' as TaskPriority,
  department: '',
}

/** Form to create a task. The list refreshes through query invalidation. */
export default function TaskForm() {
  const [form, setForm] = useState(EMPTY_FORM)
  const createTask = useCreateTask()

  function update<K extends keyof typeof form>(field: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    createTask.mutate(
      { ...form, description: form.description.trim() || null },
      { onSuccess: () => setForm(EMPTY_FORM) },
    )
  }

  return (
    <section className="card">
      <h2>Nova tarefa</h2>
      <form onSubmit={handleSubmit} className="stack">
        <input
          placeholder="Título"
          value={form.title}
          onChange={(e) => update('title', e.target.value)}
          required
        />
        <textarea
          placeholder="Descrição (opcional)"
          rows={2}
          value={form.description}
          onChange={(e) => update('description', e.target.value)}
        />
        <div className="row wrap">
          <input
            className="grow"
            placeholder="Departamento"
            value={form.department}
            onChange={(e) => update('department', e.target.value)}
            required
          />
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
          <button type="submit" disabled={createTask.isPending}>
            {createTask.isPending ? 'Salvando...' : 'Criar'}
          </button>
        </div>
        {createTask.isError && (
          <p className="error" role="alert">
            {errorMessage(createTask.error)}
          </p>
        )}
      </form>
    </section>
  )
}
