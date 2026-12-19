import { useEffect, useState, useMemo, memo, type FC, type ReactNode } from 'react'

import ProductCard from '../product/ProductCard'
import SectionHeader from '../shared/SectionHeader'
import CarouselArrows from '../shared/CarouselArrows'
import { useCartStore } from '../../store/cartStore'
import { listProducts, listCategories, adaptProduct, type ApiProduct } from '../../api/product'
import { useCarousel } from '../../hooks/useCarousel'
import ViewAllLink from '../shared/ViewAllLink'
import LoadError from '../shared/LoadError'
import { CATEGORIES } from '../../data/categories'
import { useHomeLists } from './homeInitial'
import { isSoldOut, POOL_FETCH, POOL_KEY, RAIL_FETCH, RAIL_SIZE } from '../../utils/stock'
import type { Product } from '../../types'

interface ProductCarouselProps {
  /** Text, or derived from the rail's products (e.g. the drop's date). */
  kicker?: string | ((products: Product[]) => string)
  title: ReactNode | ((products: Product[]) => ReactNode)
  /** «مشاهده‌ی همه» target; omitted when no page lists exactly this rail. */
  link?: string
  sectionId: string
  catSlug?: string
  /** Derived rail: picks from the shared home pool instead of its own list. Hidden when empty. */
  select?: (pool: Product[]) => Product[]
  /** Render on the tinted band background to break up consecutive carousels. */
  band?: boolean
  /** Rendered between the section header and the product row (e.g. category tabs). */
  subHeader?: ReactNode
  /** Pieces already shown higher on the page; the rail skips them. */
  exclude?: ReadonlySet<string>
  /** Marks the product row as the tab panel of the tabs in `subHeader`. */
  panel?: { id: string; labelledBy: string }
}

const SkeletonCard = () => (
  // ~2.2 cards visible on phones (the peek signals the row scrolls); four per row from md up.
  <div className="animate-pulse flex-shrink-0 w-[clamp(150px,42vw,272px)] md:w-auto md:[&:nth-child(n+5)]:hidden">
    <div className="aspect-square bg-plate rounded-[var(--radius)]" />
    <div className="pt-3.5 flex flex-col gap-2.5">
      <div className="h-4 bg-plate rounded w-4/5" />
      <div className="h-4 bg-plate rounded w-3/5" />
      <div className="h-5 bg-plate rounded w-2/5 mt-1" />
    </div>
  </div>
)

const SKELETONS = Array.from({ length: 5 }, (_, i) => <SkeletonCard key={i} />)

const CAT_FA_MAP = new Map(CATEGORIES.map((c) => [c.id, c.fa]))

async function resolveCategoryId(slug: string): Promise<string | undefined> {
  if (slug === 'new') return undefined
  const cats = await listCategories()
  const fa = CAT_FA_MAP.get(slug)
  return cats.find((c) => c.name === fa)?.id
}

const ProductCarousel: FC<ProductCarouselProps> = ({
  kicker,
  title,
  link,
  sectionId,
  catSlug,
  select,
  band = false,
  subHeader,
  exclude,
  panel,
}) => {
  const addItem = useCartStore((s) => s.addItem)
  // Client-fetched fallback, used only when SSR didn't provide this carousel's products. Keyed by
  // sectionId, so a tabbed rail never shows the previous tab's pieces while the next loads.
  const [fetched, setFetched] = useState<{ key: string; products: Product[] } | null>(null)
  const [failedKey, setFailedKey] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const fetchedProducts = fetched?.key === sectionId ? fetched.products : null
  const failed = failedKey === sectionId
  const fetching = fetchedProducts === null && !failed

  // Server-fetched products (props → context), so SSR already renders the real cards.
  const injected = useHomeLists()?.carousels?.[select ? POOL_KEY : sectionId]
  const hasInjected = !!injected?.length

  // Rails only merchandise what can be bought. The filter also covers a server payload
  // cached before it carried stock_count (those rows have no count and pass through).
  const products = useMemo<Product[]>(() => {
    const base = fetchedProducts
      ? fetchedProducts
      : (injected ?? []).map((p) => adaptProduct(p as ApiProduct)).filter((p) => !isSoldOut(p))
    const fresh = exclude?.size ? base.filter((p) => !exclude.has(p.id)) : base
    return select ? select(fresh) : fresh.slice(0, RAIL_SIZE)
  }, [fetchedProducts, injected, select, exclude])

  const loading = !hasInjected && fetching

  const { trackRef, canPrev, canNext, scroll, ratio, progress } = useCarousel(products.length)

  useEffect(() => {
    if (hasInjected) return
    let cancelled = false
    const load = async () => {
      try {
        const categoryId = catSlug ? await resolveCategoryId(catSlug) : undefined
        const { items } = await listProducts(
          select ? { sort: 'newest', limit: POOL_FETCH } : { categoryId, limit: RAIL_FETCH },
        )
        if (!cancelled)
          setFetched({
            key: sectionId,
            products: items.map((p) => adaptProduct(p)).filter((p) => !isSoldOut(p)),
          })
      } catch {
        if (!cancelled) setFailedKey(sectionId)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
    // `select` only changes which products are picked, not what to fetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionId, catSlug, hasInjected, reload])

  const showEmpty = !loading && products.length === 0
  // A rail that failed, or has nothing to sell, leaves the page; a tabbed rail keeps its
  // tabs so another category can still be picked.
  if ((failed && !subHeader) || (showEmpty && !failed && (select || !subHeader))) return null
  const kickerText = typeof kicker === 'function' ? kicker(products) : kicker
  const titleNode = typeof title === 'function' ? title(products) : title

  return (
    <section
      className={`${band ? 'section-band ' : ''}${showEmpty ? '' : 'cv-auto'}`}
      id={sectionId}
    >
      <div className="page-section">
        <SectionHeader
          kicker={kickerText}
          title={titleNode}
          aside={
            <>
              {link && <ViewAllLink href={link}>مشاهده‌ی همه</ViewAllLink>}
              {/* Desktop shows the first row as a grid, so the arrows are for the phone rail. */}
              <span className="contents md:hidden">
                <CarouselArrows
                  canPrev={canPrev}
                  canNext={canNext}
                  onScroll={scroll}
                  prevLabel="محصول قبلی"
                  nextLabel="محصول بعدی"
                />
              </span>
            </>
          }
        />
        {subHeader}
        {failed || showEmpty ? (
          // Keep the tab panel in the DOM in every state, so the tabs' aria-controls
          // always point at an element.
          <div
            {...(panel && {
              role: 'tabpanel',
              id: panel.id,
              'aria-labelledby': panel.labelledBy,
            })}
          >
            {failed ? (
              <LoadError
                what="محصولات"
                onRetry={() => {
                  setFailedKey(null)
                  setReload((n) => n + 1)
                }}
              />
            ) : (
              <p className="text-muted text-sm text-center py-12">
                هنوز محصولی در این بخش ثبت نشده است.
              </p>
            )}
          </div>
        ) : (
          <div
            ref={trackRef}
            {...(panel && {
              role: 'tabpanel',
              id: panel.id,
              'aria-labelledby': panel.labelledBy,
              tabIndex: 0,
            })}
            // Phones: a swipeable rail. md and up: one row of four in a grid, as in the design;
            // «مشاهده‌ی همه» leads to the rest.
            className="flex gap-3.5 sm:gap-5 overflow-x-auto scrollbar-none snap-x snap-mandatory pb-2 -mx-[var(--pad)] px-[var(--pad)] scroll-px-[var(--pad)] [direction:rtl] md:grid md:grid-cols-4 md:gap-x-5 md:overflow-visible md:mx-0 md:px-0 md:pb-0"
          >
            {loading
              ? SKELETONS
              : products.map((product) => (
                  <div
                    key={product.id}
                    className="snap-start flex-shrink-0 flex flex-col w-[clamp(150px,42vw,272px)] md:w-auto md:[&:nth-child(n+5)]:hidden"
                  >
                    {/* Below the hero and the category tiles at every width: never preloaded at high
                        priority, so they don't compete with the hero photo (the LCP). */}
                    <ProductCard product={product} onAdd={addItem} />
                  </div>
                ))}
          </div>
        )}
        {/* Touch screens have no arrows: a thin line shows how much of the rail is left.
            Its row is always there (invisible until the rail is measured as wider than the
            screen) — appearing after the first measure, it pushed the page below down. */}
        {!showEmpty && (
          <div
            className={`md:hidden mt-3 h-0.5 rounded-full bg-rule overflow-hidden ${loading || ratio >= 1 ? 'invisible' : ''}`}
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-ink-2 transition-[margin] duration-[var(--dur-fast)]"
              style={{
                width: `${ratio * 100}%`,
                marginInlineStart: `${progress * (1 - ratio) * 100}%`,
              }}
            />
          </div>
        )}
      </div>
    </section>
  )
}

export default memo(ProductCarousel)
