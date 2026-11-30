import { type FC } from 'react'
import Icon from '../icons/Icon'
import { useCartStore } from '../../store/cartStore'
import { GIFT_MESSAGE_MAX, GIFT_WRAP_PRICE } from '../../data/checkout'
import { formatToman, toFa } from '../../utils/format'

/** Drawn, not photographed: a plum "velvet" box tied with a copper ribbon. */
export const GiftBoxMark: FC<{ size?: number }> = ({ size = 48 }) => (
  <span
    aria-hidden="true"
    className="relative block shrink-0 rounded-sm overflow-hidden bg-[radial-gradient(circle_at_30%_25%,var(--color-plum-2),var(--color-plum-dark))] shadow-[inset_0_-6px_12px_color-mix(in_srgb,var(--color-ink)_25%,transparent)]"
    style={{ width: size, height: size }}
  >
    <span className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[14%] bg-copper" />
    <span className="absolute inset-x-0 top-[38%] h-[14%] bg-copper" />
  </span>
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
      <label className="flex items-center gap-3.5 px-4 py-3.5 cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink rounded-[var(--radius)]">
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
              ? 'bg-copper border-copper text-white'
              : 'bg-surface border-rule text-transparent'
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
            className="w-full resize-none rounded-sm border border-copper/25 bg-surface px-3.5 py-3 text-[14px] leading-[1.9] text-ink outline-none shadow-[var(--shadow-soft)] placeholder:text-muted focus:border-copper"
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
