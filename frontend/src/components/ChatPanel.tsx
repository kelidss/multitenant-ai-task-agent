import { useMutation } from '@tanstack/react-query'
import { ArrowUp, CircleAlert, CircleCheck, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { sendChatMessage } from '../api/chat'
import { useToast } from '../hooks/useToast'
import { errorMessage } from '../labels'
import type { Task } from '../types'
import ChatText from './ChatText'
import PriorityTag from './PriorityTag'
import AiMark from './AiMark'

interface ChatPanelProps {
  open: boolean
  onClose: () => void
  onTaskCreated: (task: Task) => void
}

interface ChatMessage {
  id: number
  role: 'user' | 'agent' | 'error'
  text: string
  createdTask?: Task
}

const SUGGESTIONS = [
  'Cadastre uma tarefa urgente chamada "Revisar relatório financeiro" para o Comercial',
  'Quais são minhas tarefas urgentes?',
  'O que está em andamento?',
]

/**
 * Chat with the AI agent in a drawer that slides from the right. It stays
 * mounted while closed, so the conversation survives closing and reopening.
 * When the agent creates a task, the list refreshes.
 */
export default function ChatPanel({ open, onClose, onTaskCreated }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const nextId = useRef(0)
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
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
        toast.ai(`Tarefa "${response.created_task.title}" criada pelo assistente.`)
        onTaskCreated(response.created_task)
      }
    },
    onError: (error) => append({ role: 'error', text: errorMessage(error) }),
  })

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
  }, [messages, send.isPending])

  // Focus the input when the drawer opens; Esc closes it.
  useEffect(() => {
    if (!open) return
    inputRef.current?.focus()
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  function submit(text: string) {
    const message = text.trim()
    if (!message || send.isPending) return
    append({ role: 'user', text: message })
    setInput('')
    send.mutate(message)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submit(input)
  }

  // Enter sends, Shift+Enter breaks the line.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit(input)
    }
  }

  return (
    <>
      {open && <div className="drawer-backdrop" onClick={onClose} />}
      <aside
        className={`chat-drawer${open ? ' open' : ''}`}
        aria-label="Assistente IA"
        aria-hidden={!open}
        inert={!open}
      >
        <header className="chat-header row between">
          <div className="row">
            <AiMark size="md" />
            <div>
              <h2>Assistente IA</h2>
              <p className="muted small">Cria e consulta suas tarefas</p>
            </div>
          </div>
          <div className="row">
            {messages.length > 0 && (
              <button
                className="ghost small"
                disabled={send.isPending}
                onClick={() => setMessages([])}
              >
                Limpar
              </button>
            )}
            <button className="ghost small" aria-label="Fechar assistente" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="chat-messages" aria-live="polite">
          {messages.length === 0 && (
            <div className="chat-welcome">
              <AiMark size="lg" />
              <div>
                <strong>Como posso ajudar?</strong>
                <p className="muted small">
                  Descreva uma tarefa em linguagem natural para cadastrá-la ou pergunte sobre as
                  suas tarefas.
                </p>
              </div>
              <div className="suggestions">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    className="suggestion"
                    disabled={send.isPending}
                    onClick={() => submit(suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <div key={message.id} className={`message ${message.role}`}>
              {message.role !== 'user' && (
                message.role === 'error' ? (
                  <span className="message-avatar" aria-hidden="true">
                    <CircleAlert size={14} />
                  </span>
                ) : (
                  <AiMark size="sm" />
                )
              )}
              <div className="message-content">
                {message.role === 'agent' ? (
                  <ChatText text={message.text} />
                ) : (
                  <p>{message.text}</p>
                )}
                {message.createdTask && (
                  <div className="created-task">
                    <span className="small created-label">
                      <CircleCheck size={14} /> Tarefa criada
                    </span>
                    <strong>{message.createdTask.title}</strong>
                    <span className="row wrap small">
                      <PriorityTag priority={message.createdTask.priority} />
                      <span className="muted">{message.createdTask.department}</span>
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}

          {send.isPending && (
            <div className="message agent" aria-label="O assistente está digitando">
              <AiMark size="sm" />
              <div className="typing">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={handleSubmit} className="chat-input">
          <div className="composer">
            <textarea
              ref={inputRef}
              rows={2}
              placeholder="Escreva uma mensagem..."
              aria-label="Mensagem para o assistente"
              value={input}
              maxLength={2000}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button
              type="submit"
              className="send-button"
              aria-label="Enviar mensagem"
              disabled={send.isPending || !input.trim()}
            >
              <ArrowUp size={16} />
            </button>
          </div>
          <span className="muted composer-hint">Enter envia · Shift+Enter quebra linha</span>
        </form>
      </aside>
    </>
  )
}
