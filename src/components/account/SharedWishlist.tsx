import { useCallback, useEffect, useRef, useState, type FC } from 'react'
import { batchProducts } from '../../api/product'
import { batchItemToProduct } from '../../store/wishlistStore'
import { useCartStore } from '../../store/cartStore'
import { GIFT_WRAP_PRICE } from '../../data/checkout'
import { formatToman } from '../../utils/format'
import { soldOutLast } from '../../utils/stock'
import ProductCard from '../product/ProductCard'
import PageHeader from '../shared/PageHeader'
import LoadError from '../shared/LoadError'
import Icon from '../icons/Icon'
import { BTN_GHOST_CLS } from '../ui/Button'
import type { Product } from '../../types'

const ID_RE = /^[0-9a-f-]{36}$/i
const MAX_SHARED = 60

/** Product ids from a shared /wishlist?ids=… link, or null when the page isn't one. */
export function readSharedIds(): string[] | null {
  if (typeof window === 'undefined') return null
  const raw = new URLSearchParams(window.location.search).get('ids')
  if (!raw) return null
  const ids = raw
    .split(',')
    .filter((id) => ID_RE.test(id))
    .slice(0, MAX_SHARED)
  return ids.length ? ids : null
}

export function sharedWishlistUrl(ids: string[]): string {
  return `${window.location.origin}/wishlist?ids=${ids.slice(0, MAX_SHARED).join(',')}`
}

/** Someone's wishlist, read-only: a gift hint. Buying from it arrives gift-wrapped. */
const SharedWishlist: FC<{ ids: string[] }> = ({ ids }) => {
  const addItem = useCartStore((s) => s.addItem)
  const setGift = useCartStore((s) => s.setGift)
  const [items, setItems] = useState<Product[] | null>(null)
  // A failed request is not an empty list: say so and offer a retry.
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let live = true
    batchProducts(ids)
      .then((rows) => {
        if (live) setItems(soldOutLast(rows.map(batchItemToProduct)))
      })
      .catch(() => {
        if (live) setFailed(true)
      })
    return () => {
      live = false
    }
  }, [ids, attempt])

  const retry = () => {
    setFailed(false)
    setItems(null)
    setAttempt((n) => n + 1)
  }

  // Gift wrap is a paid extra: switch it on with the first add from this list only, and say
  // so with a way back. Later adds leave the shopper's own choice (e.g. wrap turned off) alone.
  const wrapOffered = useRef(false)
  const [wrapAdded, setWrapAdded] = useState(false)
  const handleAdd = useCallback(
    (p: Product) => {
      addItem(p)
      if (wrapOffered.current) return
      wrapOffered.current = true
      if (!useCartStore.getState().gift.wrap) {
        setGift({ wrap: true })
        setWrapAdded(true)
      }
    },
    [addItem, setGift],
  )

  return (
    <div className="px-[clamp(20px,4vw,56px)] pb-[88px] max-w-[1480px] mx-auto">
      <div className="-mx-[clamp(20px,4vw,56px)] mb-8 border-b border-rule">
        <PageHeader
          crumbs={[{ label: 'فهرست هدیه' }]}
          title="فهرست هدیه"
          description={`این فهرست هدیه را برای شما فرستاده‌اند. با افزودن اولین قطعه از این فهرست، بسته‌بندی هدیه (${formatToman(GIFT_WRAP_PRICE)}) برای سبد خریدتان فعال می‌شود. می‌توانید آن را در سبد تغییر دهید.`}
        />
      </div>

      <div role="status" aria-live="polite">
        {wrapAdded && (
          <p className="m-0 mb-6 flex items-center gap-3 flex-wrap text-[14px] text-ink-2 bg-bg-2 rounded-[var(--radius-sm)] ps-4 pe-2 py-2">
            <Icon name="check" size={15} strokeWidth={2} />
            <span className="flex-1 min-w-0">
              بسته‌بندی هدیه ({formatToman(GIFT_WRAP_PRICE)}) به سبد خرید اضافه شد.
            </span>
            <button
              type="button"
              onClick={() => {
                setGift({ wrap: false })
                setWrapAdded(false)
              }}
              className="min-h-11 px-4 rounded-full text-[13px] text-ink underline underline-offset-4 hover:text-plum"
            >
              بدون بسته‌بندی
            </button>
          </p>
        )}
      </div>

      {failed ? (
        <LoadError what="فهرست هدیه" onRetry={retry} className="py-16" />
      ) : items === null ? (
        <div
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-[clamp(12px,1.5vw,22px)] gap-y-[clamp(28px,3vw,44px)]"
          aria-busy="true"
        >
          {ids.slice(0, 8).map((id) => (
            <div key={id} className="animate-pulse">
              <div className="aspect-square bg-plate rounded-[var(--radius)]" />
              <div className="h-4 bg-plate rounded w-4/5 mt-3.5" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-center text-muted py-16 m-0">
          در حال حاضر قطعه‌ای از این فهرست برای نمایش نیست.
        </p>
      ) : (
        <div className="products grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-[clamp(12px,1.5vw,22px)] gap-y-[clamp(28px,3vw,44px)]">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} onAdd={handleAdd} />
          ))}
        </div>
      )}

      <div className="mt-14 pt-6 border-t border-rule flex flex-wrap items-center gap-4">
        <a href="/wishlist" className={BTN_GHOST_CLS}>
          <Icon name="heart" size={15} />
          علاقه‌مندی‌های خودم
        </a>
      </div>
    </div>
  )
}

export default SharedWishlist
