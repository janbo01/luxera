import { useEffect, useMemo, useState, type FC } from 'react'

import Icon from '../icons/Icon'
import { Illustration } from '../../illustrations'
import { listProducts, adaptProduct } from '../../api/product'
import { useCartStore } from '../../store/cartStore'
import { formatToman } from '../../utils/format'
import { imgUrl } from '../../utils/cdnImage'
import type { Product } from '../../types'

interface CartUpsellProps {
  /** Toman still missing for free shipping. */
  remaining: number
  /** Ids already in the cart, so we never suggest a duplicate. */
  inCartIds: string[]
  /** Only fetch once the drawer has been opened. */
  active: boolean
}

/** Beyond this gap no single piece is a sensible nudge: it would cost far more than shipping. */
const MAX_GAP = 600_000
/** How far above the gap a suggestion may be priced. */
const MAX_OVERSHOOT = 300_000

/** One suggestion that closes the free-shipping gap, priced as close above it as possible. */
const CartUpsell: FC<CartUpsellProps> = ({ remaining, inCartIds, active }) => {
  const addItem = useCartStore((s) => s.addItem)
  const [pool, setPool] = useState<Product[] | null>(null)

  // Fetched while the browser is idle, not on open: loading it on open made the suggestion
  // land a beat after the drawer and push the rows around.
  useEffect(() => {
    if (pool) return
    let cancelled = false
    const load = () =>
      listProducts({ limit: 40 })
        .then(({ items }) => !cancelled && setPool(items.map((p) => adaptProduct(p))))
        .catch(() => !cancelled && setPool([]))
    if (active) {
      void load()
      return () => {
        cancelled = true
      }
    }
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 2000))
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout
    const handle = idle(() => void load(), { timeout: 5000 })
    return () => {
      cancelled = true
      cancelIdle(handle)
    }
  }, [active, pool])

  const pick = useMemo(() => {
    if (!pool || remaining <= 0 || remaining > MAX_GAP) return null
    return (
      pool
        .filter(
          (p) =>
            !inCartIds.includes(p.id) &&
            p.stockCount !== 0 &&
            p.price >= remaining &&
            p.price <= remaining + MAX_OVERSHOOT,
        )
        .sort((a, b) => a.price - b.price)[0] ?? null
    )
  }, [pool, remaining, inCartIds])

  if (!pick) return null

  // One compact row inside the free-shipping band, so it's visible without scrolling the cart.
  return (
    <div className="mt-3 grid grid-cols-[44px_1fr_auto] gap-3 items-center">
      <a
        href={`/product/${pick.slug ?? pick.id}`}
        className="w-11 h-11 rounded-[var(--radius-sm)] bg-plate overflow-hidden grid place-items-center [&>svg]:w-[70%] [&>svg]:h-auto"
        aria-label={pick.fa}
      >
        {pick.imageUrl ? (
          <img
            src={imgUrl(pick.imageUrl, 88, 88)}
            alt=""
            width={44}
            height={44}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <Illustration name={pick.illus} />
        )}
      </a>
      <div className="min-w-0 text-[12.5px] leading-[1.6]">
        <div className="text-ink truncate">{pick.fa}</div>
        <div className="text-muted [font-feature-settings:'tnum']">
          {formatToman(pick.price)} · ارسال رایگان می‌شود
        </div>
      </div>
      <button
        onClick={() => addItem(pick)}
        className="inline-flex items-center gap-1.5 min-h-11 px-3.5 rounded-full border border-ink text-[13px] text-ink cursor-pointer transition-colors hover:bg-ink hover:text-bg"
      >
        <Icon name="plus" size={13} />
        افزودن
      </button>
    </div>
  )
}

export default CartUpsell
