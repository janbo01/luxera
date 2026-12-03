import { type FC } from 'react'
import Icon from '../icons/Icon'
import { useCartStore } from '../../store/cartStore'
import { GIFT_MESSAGE_MAX, GIFT_WRAP_PRICE } from '../../data/checkout'
import { formatToman, toFa } from '../../utils/format'

/** A gift box: lid, body, a copper ribbon, and a bow. The old cross read as a plus. */
export const GiftBoxMark: FC<{ size?: number }> = ({ size = 48 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="block shrink-0">
    <ellipse cx="16" cy="11" rx="8" ry="5.5" fill="var(--color-copper)" />
    <ellipse cx="32" cy="11" rx="8" ry="5.5" fill="var(--color-copper)" />
    <circle cx="24" cy="12.5" r="3.2" fill="var(--color-copper-dark)" />
    <rect x="8" y="24" width="32" height="18" rx="1.5" fill="var(--color-plum-dark)" />
    <rect x="6" y="16" width="36" height="8" rx="1.5" fill="var(--color-plum)" />
    <rect x="21.5" y="16" width="5" height="26" fill="var(--color-copper)" />
    <rect x="6" y="18.5" width="36" height="4" fill="var(--color-copper)" />
  </svg>
)

/** Gift wrap toggle for the cart drawer; checkout opens with the same choice and card text. */
const CartGift: FC = () => {
  const gift = useCartStore((s) => s.gift)
  const setGift = useCartStore((s) => s.setGift)

  return (
    <div
      className={`my-5 rounded-[var(--radius)] border transition-colors ${
        gift.wrap ? 'border-copper/40 bg-copper/[.05]' : 'border-dashed border-rule'
      }`}
    >
      <label className="flex items-center gap-3.5 px-4 py-3.5 cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-plum rounded-[var(--radius)]">
        <input
          type="checkbox"
          className="sr-only"
          checked={gift.wrap}
          onChange={(e) => setGift({ wrap: e.target.checked })}
        />
        <GiftBoxMark size={44} />
        <span className="flex-1 min-w-0 flex flex-col gap-0.5">
          <span className="text-[14px] font-medium text-ink">برای هدیه است</span>
          <span className="text-[12.5px] text-muted">
            جعبه‌ی مخمل و کارتِ دست‌نویس · {formatToman(GIFT_WRAP_PRICE)}
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`w-[22px] h-[22px] rounded-xs border-[1.5px] grid place-items-center shrink-0 transition-colors ${
            gift.wrap
              ? 'bg-copper border-copper text-bg'
              : 'bg-surface border-field text-transparent'
          }`}
        >
          <Icon name="check" size={12} strokeWidth={2.5} />
        </span>
      </label>
      {gift.wrap && (
        <div className="px-4 pb-4">
          <label htmlFor="cart-gift-message" className="sr-only">
            متن کارت
          </label>
          <textarea
            id="cart-gift-message"
            rows={3}
            maxLength={GIFT_MESSAGE_MAX}
            value={gift.message}
            onChange={(e) => setGift({ message: e.target.value })}
            placeholder="متن کارت، مثلاً: یلدات مبارک، با عشق"
            className="w-full resize-none rounded-sm border border-field bg-surface px-3.5 py-3 text-[14px] leading-[1.9] text-ink shadow-[var(--shadow-soft)] placeholder:text-muted focus:border-copper"
          />
          <span className="block text-end text-[12px] text-muted [font-variant-numeric:tabular-nums]">
            {toFa(gift.message.length)} / {toFa(GIFT_MESSAGE_MAX)}
          </span>
        </div>
      )}
    </div>
  )
}

export default CartGift
