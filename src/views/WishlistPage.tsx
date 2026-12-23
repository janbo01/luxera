import { usePageMeta } from '../hooks/usePageMeta'
import { useEffect, useRef, useState, type FC } from 'react'
import { adaptChoiceFields, batchProducts } from '../api/product'
import { StockNotifyForm } from '../components/product/StockNotifyForm'
import { useWishlistStore } from '../store/wishlistStore'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'
import { useUIStore } from '../store/uiStore'
import { useHydrated } from '../hooks/useHydrated'
import { toFa } from '../utils/format'
import { CATEGORIES } from '../data/categories'
import RecentlyViewed from '../components/product/RecentlyViewed'
import Icon from '../components/icons/Icon'
import { BTN_CLS, BTN_GHOST_CLS } from '../components/ui/Button'
import ProductCard from '../components/product/ProductCard'
import PageHeader from '../components/shared/PageHeader'
import UndoToast from '../components/shared/UndoToast'
import { useWishlistUndo } from '../hooks/useWishlistUndo'
import { soldOutLast } from '../utils/stock'
import SharedWishlist, {
  readSharedIds,
  sharedWishlistUrl,
} from '../components/account/SharedWishlist'

const WishlistPage: FC = () => {
  const [sharedIds] = useState(readSharedIds)
  usePageMeta({ title: sharedIds ? 'فهرست هدیه' : 'علاقه‌مندی‌ها', noIndex: true })
  // The list lives in this browser (and a shared link's ids in its URL), so the server
  // renders a placeholder and the real list appears once the page is interactive.
  const hydrated = useHydrated()
  if (!hydrated) return <WishlistPlaceholder />
  return sharedIds ? <SharedWishlist ids={sharedIds} /> : <OwnWishlist />
}

const WishlistPlaceholder: FC = () => (
  <div className="px-[clamp(20px,4vw,56px)] pb-[88px] max-w-[1480px] mx-auto">
    <div className="-mx-[clamp(20px,4vw,56px)] mb-8 border-b border-rule">
      <PageHeader crumbs={[{ label: 'علاقه‌مندی‌ها' }]} title="علاقه‌مندی‌های شما" />
    </div>
    <div
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-[clamp(12px,1.5vw,22px)] gap-y-[clamp(28px,3vw,44px)]"
      aria-hidden="true"
    >
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-square bg-plate rounded-[var(--radius)]" />
          <div className="h-4 bg-plate rounded w-4/5 mt-3.5" />
          <div className="h-5 bg-plate rounded w-2/5 mt-3" />
        </div>
      ))}
    </div>
  </div>
)

const OwnWishlist: FC = () => {
  const { items, refreshLive } = useWishlistStore()
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  const openLogin = useUIStore((s) => s.openLogin)
  const addItem = useCartStore((s) => s.addItem)
  const undo = useWishlistUndo()

  // Fetch today's prices once so a drop since saving can be shown on the card. The grid
  // waits for the answer: drawn from the saved snapshot first, a sell-out (restock form)
  // or price drop (old-price line) arriving a moment later grew cards and moved the page.
  const [live, setLive] = useState(() => useWishlistStore.getState().items.length === 0)
  useEffect(() => {
    const ids = useWishlistStore.getState().items.map((i) => i.id)
    if (!ids.length) return
    batchProducts(ids)
      .then((rows) =>
        refreshLive(
          Object.fromEntries(
            rows.map((r) => [
              r.id,
              { price: parseFloat(r.price), stockCount: r.stock_count, ...adaptChoiceFields(r) },
            ]),
          ),
        ),
      )
      .catch(() => {})
      .finally(() => setLive(true))
  }, [refreshLive])

  // «حذف همه» disappears with the list; focus goes to the message that replaces it.
  const emptyRef = useRef<HTMLHeadingElement>(null)
  const clearAll = () => {
    undo.clearAll()
    requestAnimationFrame(() => emptyRef.current?.focus())
  }

  const [shared, setShared] = useState(false)
  const shareList = async () => {
    const url = sharedWishlistUrl(items.map((i) => i.id))
    const text = 'چند قطعه از لوکسرا که دوستشان دارم'
    try {
      if (navigator.share) {
        await navigator.share({ title: 'فهرست هدیه‌ی من', text, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setShared(true)
    } catch (e) {
      // Closing the share sheet is not an error worth a fallback.
      if (e instanceof DOMException && e.name === 'AbortError') return
      window.prompt?.('لینک را کپی کنید', url)
    }
  }

  return (
    <div className="px-[clamp(20px,4vw,56px)] pb-[88px] max-w-[1480px] mx-auto">
      <UndoToast toast={undo.toast} onUndo={undo.undo} onExpire={undo.dismiss} />
      <div className="-mx-[clamp(20px,4vw,56px)] mb-8 border-b border-rule">
        <PageHeader
          crumbs={[{ label: 'علاقه‌مندی‌ها' }]}
          title="علاقه‌مندی‌های شما"
          description={
            items.length > 0
              ? 'اگر قیمت قطعه‌ای از زمان ذخیره کردن آن کمتر شده باشد، قیمت قبلی را هم کنار قیمت فعلی می‌بینید.'
              : undefined
          }
          meta={items.length > 0 ? <span>{toFa(items.length)} قطعه</span> : undefined}
        />
        {items.length > 0 && (
          <div className="px-[clamp(20px,4vw,56px)] pb-6 -mt-2 max-w-[1480px] mx-auto">
            <button
              type="button"
              onClick={shareList}
              className="inline-flex items-center gap-2 min-h-11 px-5 rounded-full bg-plum text-bg text-[14px] font-medium cursor-pointer transition-colors hover:bg-plum-2"
            >
              <Icon name={shared ? 'check' : 'gift'} size={15} />
              {shared ? 'لینک کپی شد؛ برای عزیزانتان بفرستید' : 'فرستادن فهرست برای عزیزان'}
            </button>
            <span className="sr-only" role="status">
              {shared ? 'لینک فهرست کپی شد' : ''}
            </span>
            {!isLoggedIn && (
              <p className="m-0 mt-2 text-[13px] leading-[1.8] text-muted">
                این فهرست فقط روی همین دستگاه است.{' '}
                <button
                  type="button"
                  className="min-h-11 text-ink underline underline-offset-4 hover:text-plum"
                  onClick={() => openLogin('برای نگه‌داشتن علاقه‌مندی‌ها در حساب خود وارد شوید.')}
                >
                  برای نگه‌داشتن آن وارد شوید
                </button>
              </p>
            )}
          </div>
        )}
      </div>

      {items.length === 0 ? (
        /* Empty state */
        <div className="flex flex-col items-center justify-center pt-12 pb-10 px-6 text-center">
          <div className="w-[72px] h-[72px] bg-plate rounded-full flex items-center justify-center text-muted mb-5">
            <Icon name="heart" size={48} />
          </div>
          <h2 ref={emptyRef} tabIndex={-1} className="t-h3 m-0 mb-3 outline-none">
            هنوز قطعه‌ای ذخیره نکرده‌اید
          </h2>
          <p className="text-muted text-sm leading-[1.85] max-w-[36ch] m-0 mb-7">
            برای ذخیره کردن قطعه‌ای که دوست دارید، روی قلب کنار آن بزنید.
          </p>
          <a href="/category/new" className={BTN_CLS}>
            دیدن تازه‌ترین‌ها
            <span className="arr">
              <Icon name="arrow-left" size={16} />
            </span>
          </a>
          {/* A next step for shoppers who already know what they want, so the empty page
              isn't a dead end. Same chips as the 404 page. */}
          <nav
            aria-label="دسته‌بندی‌ها"
            className="flex flex-wrap gap-2 justify-center max-w-[520px] mt-8"
          >
            {CATEGORIES.filter((c) => !['new', 'bridal', 'mens'].includes(c.id)).map((c) => (
              <a
                key={c.id}
                href={`/category/${c.id}`}
                className="inline-flex items-center min-h-11 px-4 rounded-full border border-rule bg-surface text-[13.5px] text-ink-2 hover:border-ink hover:text-ink"
              >
                {c.fa}
              </a>
            ))}
          </nav>
          {/* Pieces opened on this device, so an empty list still offers something to save. */}
          <div className="w-full text-start mt-12">
            <RecentlyViewed />
          </div>
        </div>
      ) : !live ? (
        <div
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-[clamp(12px,1.5vw,22px)] gap-y-[clamp(28px,3vw,44px)]"
          aria-hidden="true"
        >
          {items.map((p) => (
            <div key={p.id} className="animate-pulse">
              <div className="aspect-square bg-plate rounded-[var(--radius)]" />
              <div className="h-4 bg-plate rounded w-4/5 mt-3.5" />
              <div className="h-5 bg-plate rounded w-2/5 mt-3" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* The cards are h3, so the page needs an h2 between them and its title. */}
          <h2 className="sr-only">قطعه‌های ذخیره‌شده</h2>
          {/* The same card as every other grid; a price drop since saving shows as a sale. */}
          <div className="products grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-[clamp(12px,1.5vw,22px)] gap-y-[clamp(28px,3vw,44px)]">
            {soldOutLast(items).map((product) => {
              const dropped = product.savedPrice != null && product.price < product.savedPrice
              const shown = dropped
                ? {
                    ...product,
                    oldPrice: product.savedPrice!,
                    badge: 'کاهش قیمت',
                    badgeKind: 'sale' as const,
                  }
                : product
              return (
                <div key={product.id} className="flex flex-col gap-3">
                  <ProductCard product={shown} onAdd={addItem} />
                  {/* Sold out: the wishlist is where intent is highest, so offer the restock alert here */}
                  {product.stockCount === 0 && <StockNotifyForm productId={product.id} />}
                </div>
              )
            })}
          </div>

          <div className="mt-14 pt-6 border-t border-rule flex flex-wrap items-center justify-between gap-4">
            <a href="/category/new" className={BTN_GHOST_CLS}>
              ادامه‌ی خرید
            </a>
            <button
              type="button"
              className="min-h-11 px-2 text-[13.5px] text-muted underline underline-offset-4 hover:text-ink"
              onClick={clearAll}
            >
              حذف همه
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default WishlistPage
