import { usePageMeta } from '../hooks/usePageMeta'
import { useState, useMemo, useCallback, useEffect, useRef, useDeferredValue, type FC } from 'react'
import { BTN_CLS, BTN_GHOST_CLS } from '../components/ui/Button'
import { CATEGORY_DESCRIPTIONS, CATEGORY_SEO_TITLES } from '../data/storeCopy'
import { CATEGORIES } from '../data/categories'
import { useCartStore } from '../store/cartStore'
import ProductCard from '../components/product/ProductCard'
import PullToRefresh from '../components/shared/PullToRefresh'
import CategoryHero from '../components/category/CategoryHero'
import ProductGridSkeleton, { skeletonCards } from '../components/shared/ProductSkeleton'
import FilterPanel, { MAX_PRICE, PRICE_PRESETS } from '../components/category/FilterPanel'
import { toFa, formatNumber } from '../utils/format'
import { isSoldOut, soldOutLast } from '../utils/stock'
import {
  listProducts,
  listCategories,
  listColors,
  adaptProduct,
  type ApiCategory,
  type ApiColor,
  type ApiProduct,
} from '../api/product'
import type { ServerInitialData } from '../context/initialData'
import type { Product } from '../types'
import Icon from '../components/icons/Icon'
import SoldStrip from '../components/category/SoldStrip'
import LoadError from '../components/shared/LoadError'
import { Modal } from '../components/ui/Modal'
import { LayoutGrid, Grid3x3, List, Columns4 } from 'lucide-react'
import { lastNavigationType } from '../components/layout/ScrollToTop'

declare global {
  interface Window {
    __CATEGORY_INITIAL__?: {
      categoryProducts: { items: ApiProduct[]; next_cursor: string }
      categoryResolvedId: string | null
      categoryColors?: ApiColor[]
    }
  }
}

interface CategoryInitial {
  products: Product[]
  nextCursor: string
  resolvedCatId: string | undefined
}

function getInitialCategoryData(
  slug: string | undefined,
  serverCatProducts: unknown,
  serverResolvedId: string | null | undefined,
): CategoryInitial | null {
  if (!slug) return null
  let raw: { items?: ApiProduct[]; next_cursor?: string } | null = null
  let resolvedCatId: string | null | undefined

  // SSR context path
  if (serverCatProducts && typeof serverCatProducts === 'object') {
    raw = serverCatProducts as { items?: ApiProduct[]; next_cursor?: string }
    resolvedCatId = serverResolvedId
  }
  // Client window path
  if (!raw && typeof window !== 'undefined' && window.__CATEGORY_INITIAL__) {
    raw = window.__CATEGORY_INITIAL__.categoryProducts
    resolvedCatId = window.__CATEGORY_INITIAL__.categoryResolvedId
  }
  if (!raw?.items?.length) return null
  return {
    products: raw.items.map((p) => adaptProduct(p)),
    nextCursor: raw.next_cursor ?? '',
    resolvedCatId: resolvedCatId ?? undefined,
  }
}

type SortKey = 'newest' | 'popular' | 'discount' | 'price-asc' | 'price-desc'

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'newest', label: 'جدیدترین' },
  { key: 'popular', label: 'محبوب‌ترین' },
  { key: 'discount', label: 'بیشترین تخفیف' },
  { key: 'price-asc', label: 'ارزان‌ترین' },
  { key: 'price-desc', label: 'گران‌ترین' },
]

export const PER_PAGE = 12

// Stable references — avoids creating new array/object literals on every render
const EMPTY_MATERIALS: string[] = []
const EMPTY_MATERIAL_COUNTS: Record<string, number> = {}

const VIEW_MODES = [
  { mode: 'cols-2', title: '۲ ستون', Icon: LayoutGrid },
  { mode: '', title: '۳ ستون', Icon: Grid3x3 },
  { mode: 'cols-4', title: '۴ ستون', Icon: Columns4 },
  { mode: 'list', title: 'نمای فهرستی', Icon: List },
] as const

/** Sort, filters and view as they live in the query string (?sort=&colors=&min=&max=&view=). */
export interface CategoryQuery {
  sort: SortKey
  colors: string[]
  min: number
  max: number
  view: string
}

const clampPrice = (raw: string | null, fallback: number) => {
  const n = Number(raw)
  return raw !== null && raw !== '' && Number.isFinite(n)
    ? Math.min(MAX_PRICE, Math.max(0, Math.round(n)))
    : fallback
}

/**
 * Read on the server (pages/category/[id].astro) and handed down as a prop, so the first
 * render already shows the shopper's sort, filters and view — and a shared link reopens them.
 * A gift-finder answer (?budget=b2) seeds the price range when no explicit range is given.
 */
export function parseCategoryQuery(params: URLSearchParams): CategoryQuery {
  const rawSort = params.get('sort')
  const sort = SORT_OPTIONS.some((o) => o.key === rawSort) ? (rawSort as SortKey) : 'newest'
  const colors = (params.get('colors') ?? '')
    .split(',')
    .filter((c) => /^[\w-]{1,64}$/.test(c))
    .slice(0, 20)
  const preset = PRICE_PRESETS.find((p) => p.id === params.get('budget'))
  let min = clampPrice(params.get('min'), preset?.min ?? 0)
  const max = clampPrice(params.get('max'), preset?.max ?? MAX_PRICE)
  if (min > max) min = 0
  const rawView = params.get('view') ?? ''
  const view = VIEW_MODES.some((v) => v.mode === rawView) ? rawView : ''
  return { sort, colors, min, max, view }
}

const DEFAULT_QUERY: CategoryQuery = {
  sort: 'newest',
  colors: [],
  min: 0,
  max: MAX_PRICE,
  view: '',
}

/** Server sort for a sort key; "discount" has none and re-orders on the client. */
const toApiSort = (sort: SortKey) =>
  sort === 'price-asc'
    ? 'price_asc'
    : sort === 'price-desc'
      ? 'price_desc'
      : sort === 'popular'
        ? 'most_reviewed'
        : 'newest'

const PRODUCT_SKELETON = <ProductGridSkeleton />
// One more row while «نمایش بیشتر» fetches the next server page.
const PRODUCT_SKELETON_CARDS = skeletonCards(4)

interface CategoryPageProps {
  id: string
  initialData?: ServerInitialData
  /** From the URL (/category/x?page=n), read on the server so every batch is a crawlable link. */
  initialPage?: number
  /** Sort, filters and view from the query string — see parseCategoryQuery. */
  initialQuery?: CategoryQuery
}

const CategoryPage: FC<CategoryPageProps> = ({
  id,
  initialData,
  initialPage = 1,
  initialQuery = DEFAULT_QUERY,
}) => {
  const addItem = useCartStore((s) => s.addItem)
  const category = CATEGORIES.find((c) => c.id === id)

  usePageMeta({
    title:
      ((id && CATEGORY_SEO_TITLES[id]) || category?.fa || 'دسته‌بندی') +
      (initialPage > 1 ? `، صفحه‌ی ${toFa(initialPage)}` : ''),
    description: id ? CATEGORY_DESCRIPTIONS[id] : undefined,
    canonical: id
      ? initialPage > 1
        ? `/category/${id}?page=${initialPage}`
        : `/category/${id}`
      : undefined,
  })

  const { categoryProducts: serverCatProducts, categoryResolvedId: serverResolvedId } =
    initialData ?? {}
  const [initial] = useState(() => getInitialCategoryData(id, serverCatProducts, serverResolvedId))
  // The server seeds the default listing (newest, every colour). A link that asks for a
  // server-side sort or a colour filter fetches its own list; until then the grid is a skeleton.
  const [seedFits] = useState(
    () => toApiSort(initialQuery.sort) === 'newest' && initialQuery.colors.length === 0,
  )

  const [allProducts, setAllProducts] = useState<Product[]>(() =>
    seedFits ? (initial?.products ?? []) : [],
  )
  const [loading, setLoading] = useState(!initial || !seedFits)
  // A failed first page reads as an error with a retry, never as "no products".
  const [loadFailed, setLoadFailed] = useState(false)
  // A further server page is on its way: «نمایش بیشتر» waits instead of asking twice.
  const [loadingMore, setLoadingMore] = useState(false)
  const [nextCursor, setNextCursor] = useState(() => initial?.nextCursor ?? '')

  const [sort, setSort] = useState<SortKey>(initialQuery.sort)
  const [sortOpen, setSortOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [viewMode, setViewMode] = useState<string>(initialQuery.view)
  const [page, setPage] = useState(initialPage)

  const [priceMin, setPriceMin] = useState(initialQuery.min)
  const [priceMax, setPriceMax] = useState(initialQuery.max)
  const [selectedColorIds, setSelectedColorIds] = useState<string[]>(initialQuery.colors)
  // From SSR when it has them, so the filter's colour section is in the first render.
  const [availableColors, setAvailableColors] = useState<ApiColor[]>(() => {
    const fromServer = (initialData?.categoryColors ??
      (typeof window !== 'undefined' ? window.__CATEGORY_INITIAL__?.categoryColors : undefined)) as
      ApiColor[] | undefined
    return Array.isArray(fromServer) ? fromServer : []
  })

  // null = not yet resolved; undefined = no category filter (show all / "new")
  const [resolvedCatId, setResolvedCatId] = useState<string | null | undefined>(
    initial ? initial.resolvedCatId : null,
  )

  // Skip the initial resolve + fetch when the server already seeded data for this slug.
  const skipResolveRef = useRef(!!initial)
  const skipFetchRef = useRef(!!initial && seedFits)

  // "discount" has no server sort: it re-orders the loaded products on the client.
  const apiSort = toApiSort(sort)

  const fetchProducts = useCallback(
    async (
      apiCategoryId: string | undefined,
      sortValue: string,
      colorIds?: string[],
      afterId?: string,
    ) => {
      // Appending a page keeps the grid on screen so the scroll position doesn't jump.
      if (!afterId) setLoading(true)
      else setLoadingMore(true)
      setLoadFailed(false)
      try {
        const { items, nextCursor: nc } = await listProducts({
          categoryId: apiCategoryId,
          sort: sortValue,
          colorIds,
          limit: 60,
          afterId,
        })
        if (afterId) {
          setAllProducts((prev) => [...prev, ...items.map((p) => adaptProduct(p))])
        } else {
          setAllProducts(items.map((p) => adaptProduct(p)))
        }
        setNextCursor(nc)
      } catch {
        if (!afterId) setAllProducts([])
        setLoadFailed(true)
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [],
  )

  const haveColors = availableColors.length > 0
  useEffect(() => {
    if (haveColors) return
    void listColors()
      .then(setAvailableColors)
      .catch(() => {})
  }, [haveColors])

  // Resolve the API category ID once when the route param changes.
  useEffect(() => {
    if (!id) return
    if (skipResolveRef.current) {
      skipResolveRef.current = false
      return
    }
    const resolve = async () => {
      if (id === 'new') return undefined
      const cats = await listCategories()
      const local = CATEGORIES.find((c) => c.id === id)
      return cats.find((c) => c.name === local?.fa)?.id ?? undefined
    }
    void resolve()
      .then((catId) => {
        setResolvedCatId(catId)
        setPage(1)
      })
      .catch(() => {
        setResolvedCatId(undefined)
        setPage(1)
      })
  }, [id])

  // Re-fetch whenever category, sort, or color filter changes.
  const colorKey = selectedColorIds.join(',')
  useEffect(() => {
    if (resolvedCatId === null) return
    if (skipFetchRef.current) {
      skipFetchRef.current = false
      return
    }
    void fetchProducts(
      resolvedCatId,
      apiSort,
      selectedColorIds.length ? selectedColorIds : undefined,
    )
    // colorKey is a stable primitive derived from selectedColorIds
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedCatId, apiSort, colorKey, fetchProducts])

  // Deferred price bounds keep the filter inputs snappy while the grid re-renders lazily
  const deferredPriceMin = useDeferredValue(priceMin)
  const deferredPriceMax = useDeferredValue(priceMax)

  // A preset band («زیر ۲۵۰ هزار») stops before its max, as in the gift finder (inBucket); a
  // typed «تا» keeps its max. The top of the range means no upper bound at all.
  const filtered = useMemo(() => {
    const band = PRICE_PRESETS.some(
      (b) => b.min === deferredPriceMin && b.max === deferredPriceMax && b.max < MAX_PRICE,
    )
    const underMax = (price: number) =>
      deferredPriceMax >= MAX_PRICE || (band ? price < deferredPriceMax : price <= deferredPriceMax)
    return allProducts.filter((p) => p.price >= deferredPriceMin && underMax(p.price))
  }, [allProducts, deferredPriceMin, deferredPriceMax])

  // Whatever the sort, sold-out products go to the end of the loaded list.
  const sorted = useMemo(() => {
    if (sort !== 'discount') return soldOutLast(filtered)
    const pct = (p: Product) => (p.oldPrice && p.oldPrice > p.price ? 1 - p.price / p.oldPrice : 0)
    return soldOutLast([...filtered].sort((a, b) => pct(b) - pct(a)))
  }, [filtered, sort])

  // "Most discount" is sorted on the client, so it needs every product, not just the
  // first server page: keep pulling pages while that sort is on (the catalogue is small).
  useEffect(() => {
    if (sort !== 'discount' || loading || loadingMore || nextCursor === '') return
    const colors = colorKey ? colorKey.split(',') : undefined
    // fetchProducts sets state after its request resolves, not synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchProducts(resolvedCatId ?? undefined, apiSort, colors, nextCursor)
  }, [sort, loading, loadingMore, nextCursor, fetchProducts, resolvedCatId, apiSort, colorKey])

  // `page` counts how many PER_PAGE batches are revealed, so "show more" never leaves the page.
  // Sold pieces leave the grid for the strip at the end; the grid pages through what's buyable.
  const buyable = useMemo(() => sorted.filter((p) => !isSoldOut(p)), [sorted])
  const soldList = useMemo(() => sorted.filter(isSoldOut), [sorted])
  const shown = Math.min(buyable.length, page * PER_PAGE)
  const paginated = buyable.slice(0, shown)
  const hasMoreLocal = shown < buyable.length

  const toggleColor = useCallback(
    (id: string) =>
      setSelectedColorIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
      ),
    [],
  )
  const resetFilters = useCallback(() => {
    setPriceMin(0)
    setPriceMax(MAX_PRICE)
    setSelectedColorIds([])
    setPage(1)
  }, [])

  // Sort, filters and view live in the query string (replaceState, no new history entries), so a
  // refresh, a shared link or coming back from a product reopens the same list. ?budget= from the
  // gift finder was already folded into min/max on the server. ?page= records how many batches
  // are revealed, so Back from a product gets a server render of the same length and the
  // router's saved scroll lands on the same card. It's capped at what the server's first page
  // can render (past that, the .astro page redirects to its last batch).
  const seedLastPage = useMemo(() => {
    const n = initial?.products.filter((p) => !isSoldOut(p)).length ?? 0
    return n ? Math.max(1, Math.ceil(n / PER_PAGE)) : Infinity
  }, [initial])
  useEffect(() => {
    const t = window.setTimeout(() => {
      const url = new URL(window.location.href)
      const q = url.searchParams
      const put = (key: string, value: string | null) =>
        value === null ? q.delete(key) : q.set(key, value)
      put('sort', sort !== DEFAULT_QUERY.sort ? sort : null)
      put('colors', colorKey || null)
      put('min', priceMin > 0 ? String(priceMin) : null)
      put('max', priceMax < MAX_PRICE ? String(priceMax) : null)
      put('view', viewMode || null)
      q.delete('budget')
      const urlPage = Math.min(page, seedLastPage)
      put('page', urlPage > 1 ? String(urlPage) : null)
      if (url.href !== window.location.href) {
        window.history.replaceState(window.history.state, '', url)
      }
    }, 250)
    return () => window.clearTimeout(t)
  }, [sort, colorKey, priceMin, priceMax, viewMode, page, seedLastPage])

  const handlePriceMin = useCallback((v: number) => {
    setPriceMin(v)
    setPage(1)
  }, [])
  const handlePriceMax = useCallback((v: number) => {
    setPriceMax(v)
    setPage(1)
  }, [])
  const handleToggleColor = useCallback(
    (id: string) => {
      toggleColor(id)
      setPage(1)
    },
    [toggleColor],
  )
  const handleSort = useCallback((key: SortKey) => {
    setSort(key)
    setSortOpen(false)
    setPage(1)
  }, [])

  const appliedChips = useMemo(() => {
    const colorMap = new Map(availableColors.map((c) => [c.id, c.name]))
    return [
      ...selectedColorIds.map((id) => ({
        label: colorMap.get(id) ?? 'رنگ انتخاب‌شده',
        remove: () => handleToggleColor(id),
      })),
      // One chip for the whole price range, so a single tap clears it.
      ...(priceMin > 0 || priceMax < MAX_PRICE
        ? [
            {
              label:
                priceMin > 0 && priceMax < MAX_PRICE
                  ? `${formatNumber(priceMin)} تا ${formatNumber(priceMax)} تومان`
                  : priceMin > 0
                    ? `از ${formatNumber(priceMin)} تومان`
                    : `تا ${formatNumber(priceMax)} تومان`,
              remove: () => {
                handlePriceMax(MAX_PRICE)
                handlePriceMin(0)
              },
            },
          ]
        : []),
    ]
  }, [
    selectedColorIds,
    availableColors,
    priceMin,
    priceMax,
    handleToggleColor,
    handlePriceMin,
    handlePriceMax,
  ])

  // Colour counts come from the unfiltered listing; while a colour filter narrows the list,
  // the last unfiltered counts stand, so the other colours stay pickable.
  const unfilteredColorCounts = useMemo(() => {
    if (colorKey) return null
    const counts = new Map<string, number>()
    for (const p of allProducts) {
      for (const c of p.colors ?? []) counts.set(c.id, (counts.get(c.id) ?? 0) + 1)
    }
    return counts
  }, [allProducts, colorKey])
  const [colorCounts, setColorCounts] = useState<Map<string, number> | undefined>(undefined)
  if (unfilteredColorCounts && unfilteredColorCounts !== colorCounts) {
    setColorCounts(unfilteredColorCounts)
  }

  const activeColors = selectedColorIds.length ? selectedColorIds : undefined
  const handleRefresh = useCallback(async () => {
    if (id === 'new') {
      await fetchProducts(undefined, apiSort, activeColors)
      return
    }
    const cats = await listCategories().catch(() => [] as ApiCategory[])
    const local = CATEGORIES.find((c) => c.id === id)
    const match = cats.find((c) => c.name === local?.fa)
    await fetchProducts(match?.id, apiSort, activeColors)
  }, [id, apiSort, activeColors, fetchProducts])

  // Coming back from a product (browser back) restores how far the shopper had scrolled — also
  // past what ?page= can server-render, or when the list is fetched on the client.
  // Keyed by the list itself (sort, filters, view), so an offset saved for one list never
  // lands on another.
  const restoreKey = `lx-cat:${id}?${sort}|${colorKey}|${priceMin}-${priceMax}|${viewMode}`
  const restoredRef = useRef(false)
  const sortRefs = useRef<Partial<Record<SortKey, HTMLButtonElement | null>>>({})
  useEffect(() => {
    // Once a navigation away starts, ScrollToTop may glide the page up: keep the last real offset.
    let leaving = false
    const onLeave = () => {
      leaving = true
    }
    const onScroll = () => {
      if (leaving) return
      try {
        sessionStorage.setItem(restoreKey, JSON.stringify({ page, y: window.scrollY }))
      } catch {
        /* storage unavailable */
      }
    }
    let raf = 0
    const throttled = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(onScroll)
    }
    window.addEventListener('scroll', throttled, { passive: true })
    document.addEventListener('astro:before-preparation', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', throttled)
      document.removeEventListener('astro:before-preparation', onLeave)
    }
  }, [restoreKey, page])

  useEffect(() => {
    if (restoredRef.current || loading || allProducts.length === 0) return
    restoredRef.current = true
    // In-app Back goes through the ClientRouter, which creates no navigation entry: ScrollToTop
    // records its navigationType. Only a full page load falls back to the navigation entry.
    const routed = lastNavigationType()
    const nav = performance.getEntriesByType('navigation')[0] as
      PerformanceNavigationTiming | undefined
    const isBack = routed ? routed === 'traverse' : nav?.type === 'back_forward'
    if (!isBack) return
    try {
      const saved = JSON.parse(sessionStorage.getItem(restoreKey) ?? 'null') as {
        page: number
        y: number
      } | null
      if (!saved) return
      // Deferred so the extra batches render first, then the saved offset is applied.
      window.setTimeout(() => {
        setPage(Math.max(1, saved.page))
        requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, saved.y)))
      }, 0)
    } catch {
      /* ignore malformed entry */
    }
  }, [loading, allProducts.length, restoreKey])

  if (!category) {
    return (
      <div>
        <p>این دسته‌بندی پیدا نشد.</p>
        <a href="/" className="text-plum underline underline-offset-2 mt-4 inline-block">
          بازگشت به خانه
        </a>
      </div>
    )
  }
  // «بیشترین تخفیف» only when something loaded is actually discounted.
  const hasDiscounts = allProducts.some((p) => p.oldPrice != null && p.oldPrice > p.price)
  const sortOptions = SORT_OPTIONS.filter((o) => o.key !== 'discount' || hasDiscounts)
  const currentSortLabel = SORT_OPTIONS.find((o) => o.key === sort)?.label ?? ''

  // Radio-group keys: arrows pick the next/previous sort; in RTL the left arrow goes forward.
  const onSortKeyDown = (e: React.KeyboardEvent) => {
    const n = sortOptions.length
    const i = Math.max(
      0,
      sortOptions.findIndex((o) => o.key === sort),
    )
    let to: number
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') to = (i + 1) % n
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') to = (i - 1 + n) % n
    else if (e.key === 'Home') to = 0
    else if (e.key === 'End') to = n - 1
    else return
    e.preventDefault()
    const next = sortOptions[to].key
    handleSort(next)
    sortRefs.current[next]?.focus()
  }

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="max-w-[1480px] mx-auto px-[clamp(20px,4vw,56px)]">
        <CategoryHero category={category} catId={id!} />
      </div>

      <section className="max-w-[1480px] mx-auto px-[clamp(20px,4vw,56px)]">
        {/* ── Toolbar: result count · visible sort options · view mode ── */}
        <div className="mt-6 md:mt-8 mb-6 pb-4 border-b border-rule">
          <div className="flex items-center gap-4 flex-wrap">
            <h2 className="m-0 text-[14px] font-body font-normal text-muted">
              {loading ? (
                'در حال بارگذاری…'
              ) : (
                <>
                  <span className="font-heading font-bold text-[17px] text-ink">
                    {toFa(buyable.length)}
                  </span>{' '}
                  محصول موجود
                </>
              )}
            </h2>

            <div className="flex-1" />

            {/* Sort — visible options instead of a hidden dropdown (desktop) */}
            <div
              role="radiogroup"
              aria-label="مرتب‌سازی"
              className="flex items-center gap-1 max-[1100px]:hidden"
              onKeyDown={onSortKeyDown}
            >
              <span className="text-[12.5px] text-muted me-1" aria-hidden="true">
                مرتب‌سازی:
              </span>
              {sortOptions.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  ref={(el) => {
                    sortRefs.current[opt.key] = el
                  }}
                  role="radio"
                  aria-checked={sort === opt.key}
                  // Roving tabindex: one Tab stop for the group, arrows move the choice.
                  tabIndex={sort === opt.key ? 0 : -1}
                  onClick={() => handleSort(opt.key)}
                  className={`min-h-11 px-3.5 rounded-full text-[13px] transition-colors duration-[var(--dur-fast)] cursor-pointer ${sort === opt.key ? 'bg-ink text-bg' : 'text-ink-2 hover:bg-bg-2'}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* View mode */}
            <div
              role="group"
              aria-label="نحوه‌ی نمایش"
              className="inline-flex gap-0.5 bg-surface ring-1 ring-inset ring-rule rounded-full p-1 max-sm:hidden"
            >
              {VIEW_MODES.map(({ mode, title, Icon: ModeIcon }) => (
                <button
                  key={mode || 'default'}
                  className={`w-11 h-11 rounded-full grid place-items-center cursor-pointer transition-colors duration-[var(--dur-fast)] ${viewMode === mode ? 'bg-ink text-bg' : 'text-muted hover:text-ink'}`}
                  onClick={() => setViewMode(mode)}
                  title={title}
                  aria-label={title}
                  aria-pressed={viewMode === mode}
                >
                  <ModeIcon size={15} strokeWidth={1.6} />
                </button>
              ))}
            </div>
          </div>

          {/* Applied filter chips */}
          {appliedChips.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap pt-3 scrollbar-none">
              {appliedChips.map((chip, i) => (
                <button
                  key={i}
                  onClick={chip.remove}
                  aria-label={`حذف فیلتر ${chip.label}`}
                  className="group inline-flex items-center gap-1.5 min-h-11 ps-3 pe-2 bg-surface ring-1 ring-inset ring-rule rounded-full text-[12.5px] text-ink-2 shrink-0 cursor-pointer hover:ring-ink"
                >
                  {chip.label}
                  <span className="w-5 h-5 rounded-full grid place-items-center text-muted group-hover:bg-ink group-hover:text-bg transition-colors">
                    <Icon name="x" size={10} />
                  </span>
                </button>
              ))}
              <button
                className="min-h-11 text-[12.5px] text-plum px-2 cursor-pointer shrink-0 hover:text-ink"
                onClick={resetFilters}
              >
                پاک کردن همه
              </button>
            </div>
          )}
        </div>

        {/* ── Grid: filter sidebar + product section ───────────────── */}
        <div className="grid grid-cols-[272px_1fr] gap-10 pb-[88px] max-[1100px]:grid-cols-1 max-[1100px]:pb-[120px]">
          <FilterPanel
            isOpen={filterOpen}
            onClose={() => setFilterOpen(false)}
            priceMin={priceMin}
            priceMax={priceMax}
            materials={EMPTY_MATERIALS}
            selectedColorIds={selectedColorIds}
            availableMaterials={EMPTY_MATERIALS}
            materialCounts={EMPTY_MATERIAL_COUNTS}
            availableColors={availableColors}
            colorCounts={colorCounts}
            onPriceMinChange={handlePriceMin}
            onPriceMaxChange={handlePriceMax}
            onToggleMaterial={() => {}}
            onToggleColor={handleToggleColor}
            onReset={resetFilters}
            resultCount={buyable.length}
          />

          <section>
            {loading ? (
              PRODUCT_SKELETON
            ) : loadFailed && allProducts.length === 0 ? (
              <LoadError what="محصولات" onRetry={() => void handleRefresh()} className="mt-6" />
            ) : paginated.length > 0 ? (
              <div className={`products-grid${viewMode ? ` ${viewMode}` : ''}`}>
                {paginated.map((p, i) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    onAdd={addItem}
                    priority={i < 4}
                    layout={viewMode === 'list' ? 'list' : 'grid'}
                  />
                ))}
                {loadingMore && PRODUCT_SKELETON_CARDS}
              </div>
            ) : soldList.length > 0 ? (
              <p className="mt-12 text-center text-ink-2 text-[14.5px]">
                این محصولات فعلاً موجود نیستند. برای دریافت پیامک موجودی، محصول دلخواهتان را از فهرست
                زیر انتخاب کنید.
              </p>
            ) : (
              <div className="mt-12 p-8 bg-surface rounded-[var(--radius)] grid grid-cols-[auto_1fr_auto] gap-6 items-center border border-rule max-sm:grid-cols-1 max-sm:text-center max-sm:p-6">
                <span className="w-16 h-16 rounded-full bg-bg-2 grid place-items-center text-copper shrink-0 max-sm:mx-auto">
                  <Icon name="search" size={30} strokeWidth={1.4} />
                </span>
                <div>
                  <h2 className="font-heading text-[18px] font-semibold m-0 mb-1">
                    {appliedChips.length
                      ? 'محصولی با این فیلترها پیدا نشد'
                      : 'فعلاً محصولی در این دسته نیست'}
                  </h2>
                  <p className="m-0 text-muted text-[13px]">
                    {appliedChips.length
                      ? 'بعضی از فیلترها را بردارید یا همه را پاک کنید.'
                      : 'برای دیدن بخش‌های دیگر فروشگاه به صفحه‌ی اصلی بروید.'}
                  </p>
                </div>
                {appliedChips.length > 0 ? (
                  <button
                    className={BTN_CLS}
                    onClick={resetFilters}
                    style={{ padding: '11px 18px' }}
                  >
                    پاک کردن فیلترها
                  </button>
                ) : (
                  <a className={BTN_CLS} href="/">
                    بازگشت به خانه
                  </a>
                )}
              </div>
            )}

            {/* Show more: reveals the next batch, then pulls the next server page when needed */}
            {!loading && (hasMoreLocal || nextCursor !== '') && (
              <div className="mt-12 pt-6 border-t border-rule flex flex-col items-center gap-3">
                <span className="text-[13px] text-muted" aria-live="polite">
                  {toFa(shown)} از {toFa(buyable.length)}
                  {nextCursor !== '' && !hasMoreLocal ? '+' : ''} محصول موجود
                </span>
                <div
                  className="w-[200px] h-1 rounded-full bg-plate overflow-hidden"
                  aria-hidden="true"
                >
                  <div
                    className="h-full bg-copper"
                    style={{ width: `${Math.round((shown / Math.max(1, buyable.length)) * 100)}%` }}
                  />
                </div>
                {hasMoreLocal ? (
                  <a
                    href={`/category/${id}?page=${page + 1}`}
                    className={BTN_GHOST_CLS}
                    onClick={(e) => {
                      e.preventDefault()
                      setPage((p) => p + 1)
                    }}
                  >
                    نمایش بیشتر
                  </a>
                ) : (
                  <button
                    className={BTN_GHOST_CLS}
                    disabled={loadingMore}
                    aria-busy={loadingMore || undefined}
                    onClick={() => {
                      if (!loadingMore)
                        void fetchProducts(
                          resolvedCatId ?? undefined,
                          apiSort,
                          activeColors,
                          nextCursor,
                        ).then(() => setPage((p) => p + 1))
                    }}
                  >
                    {loadingMore ? 'در حال بارگذاری…' : 'نمایش بیشتر'}
                  </button>
                )}
                {loadFailed && !loadingMore && allProducts.length > 0 && (
                  <p className="m-0 text-[13px] text-sale" role="alert">
                    بقیه‌ی محصولات نمایش داده نشدند. دوباره «نمایش بیشتر» را بزنید.
                  </p>
                )}
              </div>
            )}
            {!loading && soldList.length > 0 && (
              // Open when nothing is buyable: the message above points to this list.
              <SoldStrip products={soldList} open={paginated.length === 0} />
            )}
          </section>
        </div>
      </section>

      {/* ── Mobile sticky action bar ─────────────────────────────── */}
      <div
        className={`hidden max-[1100px]:flex fixed bottom-[var(--nav-bar)] inset-x-0 z-[var(--z-nav)] bg-bg/95 backdrop-blur-[10px] border-t border-rule px-4 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom,0px))] max-[720px]:pb-2.5 gap-2 transition-transform duration-[var(--dur-panel)] ease-[var(--ease-lux)] ${filterOpen ? 'translate-y-[calc(100%+var(--nav-bar))] pointer-events-none' : ''}`}
      >
        {/* Filter button */}
        <button
          onClick={() => setFilterOpen(true)}
          className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] bg-ink text-bg rounded-full text-[13.5px] font-body cursor-pointer transition-opacity duration-[var(--dur-fast)] active:opacity-80"
        >
          <Icon name="sliders" size={14} />
          فیلترها
          {appliedChips.length > 0 && (
            <span className="min-w-5 h-5 px-1 rounded-full bg-plum text-bg text-[12px] grid place-items-center flex-shrink-0">
              {toFa(appliedChips.length)}
            </span>
          )}
        </button>

        {/* Sort: a small bottom sheet with one radio group */}
        <div className="flex-1">
          <button
            onClick={() => setSortOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={sortOpen}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] bg-surface border border-rule rounded-full text-[13.5px] font-body cursor-pointer transition-[border-color] duration-[var(--dur-fast)] hover:border-ink active:border-ink"
          >
            <span className="text-muted text-[13px]">مرتب‌سازی:</span>
            <span>{currentSortLabel}</span>
            <Icon name="chevron-down" size={12} />
          </button>
        </div>
      </div>
      {sortOpen && (
        <Modal
          onClose={() => setSortOpen(false)}
          ariaLabelledBy="sort-sheet-title"
          size="sm"
          sheetOnPhone
          className="p-5 pb-[calc(20px+env(safe-area-inset-bottom))]"
        >
          <h2 id="sort-sheet-title" className="font-heading text-[16px] font-bold m-0 mb-3">
            مرتب‌سازی
          </h2>
          <div role="radiogroup" aria-labelledby="sort-sheet-title" className="flex flex-col">
            {sortOptions.map((opt) => (
              <label
                key={opt.key}
                className="flex items-center justify-between gap-3 min-h-12 px-1 border-b border-rule last:border-b-0 text-[14px] cursor-pointer"
              >
                <span className={sort === opt.key ? 'text-plum font-medium' : 'text-ink-2'}>
                  {opt.label}
                </span>
                <input
                  type="radio"
                  name="category-sort"
                  value={opt.key}
                  checked={sort === opt.key}
                  onChange={() => handleSort(opt.key)}
                  className="w-[18px] h-[18px] accent-[var(--color-plum)] cursor-pointer"
                />
              </label>
            ))}
          </div>
        </Modal>
      )}
    </PullToRefresh>
  )
}

export default CategoryPage
