import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { sendChatMessage } from '../api/chat'
import { useToast } from '../hooks/useToast'
import { errorMessage, PRIORITY_LABELS } from '../labels'
import type { Task } from '../types'

interface ChatPanelProps {
  onTaskCreated: (task: Task) => void
}

interface ChatMessage {
  id: number
  role: 'user' | 'agent' | 'error'
  text: string
  createdTask?: Task
}

/** Chat with the AI agent. When the agent creates a task, the list refreshes. */
export default function ChatPanel({ onTaskCreated }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const nextId = useRef(0)
  const endRef = useRef<HTMLDivElement>(null)
  const toast = useToast()

  function append(message: Omit<ChatMessage, 'id'>) {
    setMessages((current) => [...current, { ...message, id: nextId.current++ }])
  }

  const send = useMutation({
    mutationFn: sendChatMessage,
    onSuccess: (response) => {
      append({
        role: 'agent',
        text: response.reply,
        createdTask: response.created_task ?? undefined,
      })
      if (response.created_task) {
        toast.success(`Tarefa "${response.created_task.title}" criada pelo assistente.`)
        onTaskCreated(response.created_task)
      }
    },
    onError: (error) => append({ role: 'error', text: errorMessage(error) }),
  })

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
  }, [messages, send.isPending])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = input.trim()
    if (!message || send.isPending) return
    append({ role: 'user', text: message })
    setInput('')
    send.mutate(message)
  }

  return (
    <aside className="card stack chat">
      <h2>Assistente IA</h2>

      <div className="chat-messages" aria-live="polite">
        {messages.length === 0 && (
          <p className="muted">
            Ex.: “Cadastre uma tarefa urgente chamada ‘Revisar relatório financeiro’
            para o departamento Comercial” ou “Quais são minhas tarefas urgentes?”
          </p>
        )}
        {messages.map((message) => (
          <div key={message.id} className={`bubble ${message.role}`}>
            <p>{message.text}</p>
            {message.createdTask && (
              <p className="small">
                ✓ Tarefa criada: <strong>{message.createdTask.title}</strong> (
                {PRIORITY_LABELS[message.createdTask.priority]},{' '}
                {message.createdTask.department})
              </p>
            )}
          </div>
        ))}
        {send.isPending && <p className="muted">Pensando...</p>}
        <div ref={endRef} />
      </div>

      <form onSubmit={handleSubmit} className="row">
        <input
          className="grow"
          placeholder="Escreva uma mensagem"
          aria-label="Mensagem para o assistente"
          value={input}
          maxLength={2000}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit" disabled={send.isPending || !input.trim()}>
          Enviar
        </button>
      </form>
    </aside>
  )
}
