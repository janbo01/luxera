import { useCallback, useEffect, useState, type FC } from 'react'
import { batchProducts } from '../../api/product'
import { batchItemToProduct } from '../../store/wishlistStore'
import { useCartStore } from '../../store/cartStore'
import { GIFT_WRAP_PRICE } from '../../data/checkout'
import { formatToman } from '../../utils/format'
import { soldOutLast } from '../../utils/stock'
import ProductCard from '../product/ProductCard'
import PageHeader from '../shared/PageHeader'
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
  const [items, setItems] = useState<Product[] | null>(null)

  useEffect(() => {
    batchProducts(ids)
      .then((rows) => setItems(soldOutLast(rows.map(batchItemToProduct))))
      .catch(() => setItems([]))
  }, [ids])

  const handleAdd = useCallback(
    (p: Product) => {
      addItem(p)
      useCartStore.getState().setGift({ wrap: true })
    },
    [addItem],
  )

  return (
    <div className="px-[clamp(20px,4vw,56px)] pb-[88px] max-w-[1480px] mx-auto">
      <div className="-mx-[clamp(20px,4vw,56px)] mb-8 border-b border-rule">
        <PageHeader
          crumbs={[{ label: 'فهرست هدیه' }]}
          title="فهرست هدیه"
          description={`این فهرست هدیه را برای شما فرستاده‌اند. با افزودن یک قطعه از این فهرست، بسته‌بندی هدیه (${formatToman(GIFT_WRAP_PRICE)}) برای سبد خریدتان فعال می‌شود. می‌توانید آن را در سبد تغییر دهید.`}
        />
      </div>

      {items === null ? (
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
