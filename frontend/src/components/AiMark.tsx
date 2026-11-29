import { Bot } from 'lucide-react'

type Size = 'xs' | 'sm' | 'md' | 'lg'

// xs/sm match the other line icons of the app (menu, buttons).
const ICON_SIZE: Record<Size, number> = { xs: 16, sm: 16, md: 20, lg: 26 }

/**
 * The AI symbol used everywhere the assistant is involved: the same robot
 * line icon, in the color of the surrounding text, like the other icons.
 */
export default function AiMark({ size = 'sm' }: { size?: Size }) {
  return (
    <span className={`ai-mark ai-mark-${size}`} aria-hidden="true">
      <Bot size={ICON_SIZE[size]} />
    </span>
  )
}
