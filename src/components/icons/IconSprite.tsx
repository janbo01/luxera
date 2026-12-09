import type { FC } from 'react'
import { ArrowLeft, ChevronLeft, Heart, ShoppingBag, type LucideProps } from 'lucide-react'

type LucideIcon = FC<LucideProps>

/**
 * Icons drawn many times per page (bag ×46, heart ×29, chevron-left ×13 and arrow-left ×8 on
 * the home page). Icon renders these as `<use href="#lx-i-…">` pointing at one hidden copy
 * here, instead of repeating the full SVG every time (~25 KB of home-page HTML).
 */
export const SPRITE_ICONS: Record<string, LucideIcon> = {
  bag: ShoppingBag,
  heart: Heart,
  'chevron-left': ChevronLeft,
  arrow: ArrowLeft,
  'arrow-left': ArrowLeft,
}

export const spriteId = (name: string) => `lx-i-${name}`

/**
 * The hidden sheet behind those icons. BaseLayout renders it on the server only (no client
 * directive, so no JS), and every page uses BaseLayout. Each symbol wraps the real lucide
 * icon, so the drawing always matches the installed lucide-react. stroke-width="inherit"
 * lets each <use> set its own weight on its outer <svg>.
 */
const IconSprite: FC = () => (
  <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute', overflow: 'hidden' }}>
    {Object.entries(SPRITE_ICONS).map(([name, Comp]) => (
      <symbol key={name} id={spriteId(name)} viewBox="0 0 24 24">
        <Comp size={24} strokeWidth={'inherit' as unknown as number} />
      </symbol>
    ))}
  </svg>
)

export default IconSprite
