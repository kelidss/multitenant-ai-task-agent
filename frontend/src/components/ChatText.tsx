import type { ReactNode } from 'react'

/** "a **b** c" -> ["a ", <strong>b</strong>, " c"]. */
function renderInline(text: string): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, index) =>
      part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
        <strong key={index}>{part.slice(2, -2)}</strong>
      ) : (
        part
      ),
    )
}

const LIST_ITEM = /^\s*[-*•]\s+/

/**
 * Renders the small subset of Markdown the model uses in its replies
 * (bold and bullet lists) as React elements. No HTML is injected, so the
 * text is always escaped by React.
 */
export default function ChatText({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  let items: string[] = []

  function flushList() {
    if (items.length === 0) return
    blocks.push(
      <ul key={`list-${blocks.length}`}>
        {items.map((item, index) => (
          <li key={index}>{renderInline(item)}</li>
        ))}
      </ul>,
    )
    items = []
  }

  for (const line of text.split('\n')) {
    if (LIST_ITEM.test(line)) {
      items.push(line.replace(LIST_ITEM, ''))
      continue
    }
    flushList()
    if (line.trim()) blocks.push(<p key={`p-${blocks.length}`}>{renderInline(line)}</p>)
  }
  flushList()

  return <div className="chat-text">{blocks}</div>
}
