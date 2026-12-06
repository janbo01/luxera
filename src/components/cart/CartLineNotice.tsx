import { type FC } from 'react'
import { formatToman, toFa } from '../../utils/format'
import type { CartLineNote } from '../../store/cartStore'

interface CartLineNoticeProps {
  note: CartLineNote | undefined
  /** The line's current unit price (already updated by the live check). */
  price: number
  className?: string
}

/** What changed on a cart line since it was added: price, stock left, or a sell-out. */
const CartLineNotice: FC<CartLineNoticeProps> = ({ note, price, className = '' }) => {
  if (!note) return null
  const lines: { text: string; tone: string }[] = []
  if (note.soldOut) {
    lines.push({
      text: 'این قطعه دیگر موجود نیست. برای ادامه، آن را از سبد حذف کنید.',
      tone: 'text-sale',
    })
  } else if (note.clampedTo !== undefined) {
    lines.push({
      text: `فقط ${toFa(note.clampedTo)} عدد موجود است. تعداد در سبد شما تغییر کرد.`,
      tone: 'text-copper-dark',
    })
  }
  if (note.prevPrice !== undefined) {
    lines.push({
      text: `قیمت از ${formatToman(note.prevPrice)} به ${formatToman(price)} ${price < note.prevPrice ? 'کاهش' : 'افزایش'} یافت.`,
      tone: price < note.prevPrice ? 'text-ok' : 'text-copper-dark',
    })
  }
  if (!lines.length) return null
  return (
    <span className={`flex flex-col gap-0.5 text-[12px] leading-[1.6] ${className}`}>
      {lines.map((l) => (
        <span key={l.text} className={l.tone}>
          {l.text}
        </span>
      ))}
    </span>
  )
}

export default CartLineNotice
