import { usePageMeta } from '../hooks/usePageMeta'
import { useEffect, useCallback, useMemo, useState, type FC } from 'react'
import { CATEGORIES } from '../data/categories'
import { useSearchStore } from '../store/searchStore'
import { useCartStore } from '../store/cartStore'
import ProductCard from '../components/product/ProductCard'
import PageHeader from '../components/shared/PageHeader'
import { BTN_GHOST_CLS } from '../components/ui/Button'
import PullToRefresh from '../components/shared/PullToRefresh'
import Icon from '../components/icons/Icon'
import LoadError from '../components/shared/LoadError'
import { skeletonCards } from '../components/shared/ProductSkeleton'
import { Illustration } from '../illustrations'
import { normalizeQuery, toFa } from '../utils/format'
import { SEARCH_MIN_QUERY_LENGTH } from '../utils/constants'
import { listProducts, adaptProduct, type ApiProduct } from '../api/product'
import { isSoldOut, soldOutLast } from '../utils/stock'
import type { Product } from '../types'

// Results and their loading placeholders share one grid, so nothing jumps when they arrive.
const RESULTS_GRID_CLS = 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-[18px]'
const RESULT_SKELETON_CARDS = skeletonCards(8)

type SortKey = 'relevance' | 'price-asc' | 'price-desc'

interface SearchResultsPageProps {
  q?: string
  /** ?sort= read on the server (pages/search.astro), so Back from a product keeps the order. */
  sort?: string
  /** Matches fetched on the server (pages/search.astro); null when that fetch failed. */
  initial?: unknown[] | null
}

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'relevance', label: 'مرتبط‌ترین' },
  { key: 'price-asc', label: 'ارزان‌ترین' },
  { key: 'price-desc', label: 'گران‌ترین' },
]

/** The whole catalogue is about a hundred pieces, so one request returns every match. */
export const RESULT_LIMIT = 100

export const parseSearchSort = (raw: string | null | undefined): SortKey =>
  SORTS.some((s) => s.key === raw) ? (raw as SortKey) : 'relevance'

const SearchResultsPage: FC<SearchResultsPageProps> = ({ q: qProp, sort: sortProp, initial }) => {
  usePageMeta({ title: 'نتایج جست‌وجو', noIndex: true })
  const q =
    qProp ??
    (typeof window !== 'undefined'
      ? (new URLSearchParams(window.location.search).get('q') ?? '')
      : '')
  const canSearch = normalizeQuery(q).length >= SEARCH_MIN_QUERY_LENGTH
  const addItem = useCartStore((s) => s.addItem)
  const { commit } = useSearchStore()

  // With server results the first paint is the grid itself; the island doesn't refetch.
  const seeded = canSearch && Array.isArray(initial)
  const [products, setProducts] = useState<Product[]>(() =>
    seeded ? (initial as ApiProduct[]).map((p) => adaptProduct(p)) : [],
  )
  // Start in the loading state when there's a query to run: starting at false painted the
  // "no results" block for a frame, then the skeleton, then the results — each swap a jump.
  const [loading, setLoading] = useState(canSearch && !seeded)
  const [failed, setFailed] = useState(false)
  const [sort, setSort] = useState<SortKey>(() =>
    parseSearchSort(
      sortProp ??
        (typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('sort')
          : null),
    ),
  )
  // The order lives in ?sort= (replaceState, no new history entry), as on category pages.
  useEffect(() => {
    const url = new URL(window.location.href)
    if (sort === 'relevance') url.searchParams.delete('sort')
    else url.searchParams.set('sort', sort)
    if (url.href !== window.location.href) {
      window.history.replaceState(window.history.state, '', url)
    }
  }, [sort])
  const [draft, setDraft] = useState(q)

  const load = useCallback(async (query: string) => {
    const trimmed = normalizeQuery(query)
    if (trimmed.length < SEARCH_MIN_QUERY_LENGTH) {
      setProducts([])
      return
    }
    setLoading(true)
    setFailed(false)
    try {
      const { items } = await listProducts({ q: trimmed, limit: RESULT_LIMIT })
      setProducts(items.map((p) => adaptProduct(p)))
    } catch {
      setProducts([])
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (q) commit(q)
    if (seeded) return
    // load() sets state after an await; the rule can't see that it's asynchronous.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(q)
  }, [q, commit, load, seeded])

  // Nothing matched: show the newest pieces under the message, so the page isn't a dead end.
  const nothingFound = canSearch && !loading && !failed && products.length === 0
  const [newest, setNewest] = useState<Product[]>([])
  useEffect(() => {
    if (!nothingFound) return
    let cancelled = false
    listProducts({ limit: 12 })
      .then(({ items }) => {
        if (!cancelled)
          setNewest(
            items
              .map((p) => adaptProduct(p))
              .filter((p) => !isSoldOut(p))
              .slice(0, 4),
          )
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [nothingFound])

  const sorted = useMemo(() => {
    if (sort === 'relevance') return soldOutLast(products)
    const dir = sort === 'price-asc' ? 1 : -1
    return soldOutLast([...products].sort((a, b) => (a.price - b.price) * dir))
  }, [products, sort])

  const handleRefresh = useCallback(() => load(q), [load, q])

  const searchForm = (
    <form action="/search" method="get" role="search" className="flex gap-2 w-full md:w-[360px]">
      <label htmlFor="search-page-q" className="sr-only">
        جست‌وجو در فروشگاه
      </label>
      <input
        id="search-page-q"
        name="q"
        type="search"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="جست‌وجو در فروشگاه…"
        enterKeyHint="search"
        className="flex-1 min-w-0 min-h-12 px-4 rounded-full bg-surface border border-field text-[15px] text-ink outline-none focus:border-ink"
      />
      <button
        type="submit"
        aria-label="جست‌وجو"
        className="w-12 h-12 shrink-0 grid place-items-center rounded-full bg-ink text-bg"
      >
        <Icon name="search" size={17} />
      </button>
    </form>
  )

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <PageHeader
        crumbs={[{ label: 'نتایج جست‌وجو' }]}
        title={q ? `جست‌وجو: «${q}»` : 'جست‌وجو'}
        meta={
          loading ? (
            <span>در حال جست‌وجو…</span>
          ) : canSearch && !failed ? (
            <span role="status">{toFa(products.length)} نتیجه</span>
          ) : null
        }
        aside={searchForm}
      />

      <section className="max-w-[var(--maxw)] mx-auto px-[var(--pad)] pb-20">
        {/* Shown (disabled) while loading too, so the results don't land under a sort bar
            that then pushes them down. */}
        {(loading || products.length > 1) && (
          <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="ترتیب نتایج">
            {SORTS.map((s) => (
              <button
                key={s.key}
                type="button"
                aria-pressed={sort === s.key}
                disabled={loading}
                onClick={() => setSort(s.key)}
                className={`min-h-11 px-4 rounded-full text-[13.5px] border transition-colors ${
                  sort === s.key
                    ? 'bg-ink text-bg border-ink'
                    : 'bg-surface text-ink-2 border-rule hover:border-ink'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className={RESULTS_GRID_CLS} aria-busy="true" aria-label="در حال جست‌وجو">
            {RESULT_SKELETON_CARDS}
          </div>
        ) : failed ? (
          <LoadError what="نتایج جست‌وجو" onRetry={() => void load(q)} className="min-h-[40vh]" />
        ) : sorted.length > 0 ? (
          <>
            {/* Product cards use h3 titles; this keeps the heading outline h1 → h2 → h3. */}
            <h2 className="sr-only">نتایج جست‌وجو</h2>
            <div className={`products ${RESULTS_GRID_CLS}`}>
              {/* The first row is in view on load (and holds the LCP image): fetch it eagerly. */}
              {sorted.map((p, i) => (
                <ProductCard key={p.id} product={p} onAdd={addItem} priority={i < 4} />
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-4 py-16 text-center min-h-[40vh]">
            <div className="w-36 h-36 text-muted opacity-[0.55]">
              <Illustration name="SearchEmpty" />
            </div>
            <p className="text-[20px] leading-[1.6] text-ink m-0" role="status">
              {canSearch ? `نتیجه‌ای برای «${q}» پیدا نشد` : 'دنبال چه محصولی می‌گردید؟'}
            </p>
            <p className="text-sm leading-[1.8] text-muted m-0">
              {canSearch
                ? 'با عبارت کوتاه‌تری جست‌وجو کنید یا یکی از دسته‌ها را ببینید.'
                : `برای جست‌وجو دست‌کم ${toFa(SEARCH_MIN_QUERY_LENGTH)} حرف بنویسید یا یکی از دسته‌ها را انتخاب کنید.`}
            </p>
            <div className="flex flex-wrap gap-2.5 justify-center my-1 mb-2">
              {CATEGORIES.slice(0, 6).map((c) => (
                <a
                  key={c.id}
                  href={`/category/${c.id}`}
                  className="inline-flex items-center min-h-11 bg-surface border border-rule rounded-full px-4 text-[13.5px] text-ink-2 transition-colors hover:border-ink hover:text-ink"
                >
                  {c.fa}
                </a>
              ))}
            </div>
            <a href="/category/new" className={BTN_GHOST_CLS}>
              دیدن همه‌ی محصولات
            </a>
          </div>
        )}
        {nothingFound && newest.length > 0 && (
          <section aria-labelledby="search-newest" className="mt-4">
            <h2 id="search-newest" className="t-h2 m-0 mb-6 text-ink">
              تازه‌ترین مدل‌ها
            </h2>
            <div className={`products ${RESULTS_GRID_CLS}`}>
              {newest.map((p) => (
                <ProductCard key={p.id} product={p} onAdd={addItem} />
              ))}
            </div>
          </section>
        )}
      </section>
    </PullToRefresh>
  )
}

export default SearchResultsPage
