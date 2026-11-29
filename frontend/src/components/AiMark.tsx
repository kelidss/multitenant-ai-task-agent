import { Bot } from 'lucide-react'

type Size = 'xs' | 'sm' | 'md' | 'lg'

const ICON_SIZE: Record<Size, number> = { xs: 15, sm: 18, md: 22, lg: 30 }

/**
 * The AI symbol used everywhere the assistant is involved: a white robot on
 * a purple tile. Same look in every size, so AI features are easy to spot.
 */
export default function AiMark({ size = 'sm' }: { size?: Size }) {
  return (
    <span className={`ai-mark ai-mark-${size}`} aria-hidden="true">
      <Bot size={ICON_SIZE[size]} strokeWidth={1.75} />
    </span>
  )
}
