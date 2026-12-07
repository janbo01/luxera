import { usePageMeta } from '../hooks/usePageMeta'
import { useEffect, useState, useRef, useMemo, type FC } from 'react'
import ProductCard from '../components/product/ProductCard'
import PageIntro from '../components/shared/PageIntro'
import LoadError from '../components/shared/LoadError'
import Breadcrumb from '../components/shared/Breadcrumb'
import { toFa } from '../utils/format'
import { isSoldOut, soldOutLast } from '../utils/stock'
import { skeletonCards } from '../components/shared/ProductSkeleton'
import { collectionDescription } from '../data/storeCopy'
import { LABELS } from '../data/navigation'
import { useCartStore } from '../store/cartStore'
import { getCollectionBySlug, adaptProduct, type ApiCollectionDetail } from '../api/product'
import { imgSet } from '../utils/cdnImage'
import type { ServerInitialData } from '../context/initialData'
import type { Product } from '../types'

declare global {
  interface Window {
    __COLLECTION_INITIAL__?: ApiCollectionDetail
  }
}

function getInitialCollection(
  slug: string | undefined,
  serverCollection: unknown,
): ApiCollectionDetail | null {
  if (!slug) return null
  if (
    serverCollection &&
    typeof serverCollection === 'object' &&
    (serverCollection as ApiCollectionDetail).slug === slug
  )
    return serverCollection as ApiCollectionDetail
  if (typeof window !== 'undefined' && window.__COLLECTION_INITIAL__?.slug === slug)
    return window.__COLLECTION_INITIAL__
  return null
}

// One grid for the products and their loading placeholders, so nothing jumps when they arrive.
const GRID_CLS =
  'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-[clamp(12px,1.5vw,22px)] gap-y-[clamp(28px,3vw,44px)]'

interface CollectionDetailPageProps {
  slug: string
  initialData?: ServerInitialData
}

const CollectionDetailPage: FC<CollectionDetailPageProps> = ({ slug, initialData }) => {
  const addItem = useCartStore((s) => s.addItem)

  const { collection: serverCollection } = initialData ?? {}
  const [initial] = useState(() => getInitialCollection(slug, serverCollection))

  const [collection, setCollection] = useState<ApiCollectionDetail | null>(initial)
  const [products, setProducts] = useState<Product[]>(() =>
    initial ? initial.products.map((p) => adaptProduct(p)) : [],
  )
  const [loading, setLoading] = useState(!initial)
  // 'missing' = the API said 404; 'failed' = anything else, which a retry may fix.
  const [error, setError] = useState<'' | 'missing' | 'failed'>('')
  const [reload, setReload] = useState(0)
  const seededSlugRef = useRef<string | null>(initial?.slug ?? null)

  const collectionJsonLd = useMemo(() => {
    if (!collection || !slug) return undefined
    return {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: collection.name_fa,
      url: `https://luxera.ir/collections/${slug}`,
      numberOfItems: products.length,
      itemListElement: products.slice(0, 20).map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: p.fa,
        url: `https://luxera.ir/product/${p.slug ?? p.id}`,
      })),
    }
  }, [collection, slug, products])

  const [sort, setSort] = useState<'default' | 'price-asc' | 'price-desc'>('default')
  // Whatever the order, sold pieces go last, as on category and search pages.
  const sortedProducts = useMemo(() => {
    if (sort === 'default') return soldOutLast(products)
    const dir = sort === 'price-asc' ? 1 : -1
    return soldOutLast([...products].sort((a, b) => (a.price - b.price) * dir))
  }, [products, sort])
  const buyableCount = products.filter((p) => !isSoldOut(p)).length

  usePageMeta({
    title: collection?.name_fa ?? LABELS.collections,
    description: collection
      ? collectionDescription(collection.name_fa, collection.description)
      : undefined,
    canonical: slug ? `/collections/${slug}` : undefined,
    jsonLd: collectionJsonLd,
  })

  useEffect(() => {
    if (!slug) return
    if (seededSlugRef.current === slug) {
      seededSlugRef.current = null
      return
    }
    void (async () => {
      setLoading(true)
      setError('')
      try {
        const col = await getCollectionBySlug(slug)
        setCollection(col)
        setProducts(col.products.map((p) => adaptProduct(p)))
      } catch (e) {
        setError((e as { status?: number })?.status === 404 ? 'missing' : 'failed')
      } finally {
        setLoading(false)
      }
    })()
  }, [slug, reload])

  if (loading) {
    return (
      <div className="max-w-[var(--maxw)] mx-auto px-[var(--pad)] pt-10 pb-2">
        <div className="animate-pulse mb-10" aria-hidden="true">
          <div className="h-4 w-24 bg-plate rounded-xs" />
          <div className="h-9 w-64 max-w-full bg-plate rounded-xs mt-4" />
          <div className="h-4 w-80 max-w-full bg-plate rounded-xs mt-4" />
        </div>
        <div
          className={GRID_CLS}
          aria-busy="true"
          role="status"
          aria-label="در حال بارگذاری محصولات"
        >
          {skeletonCards(8)}
        </div>
      </div>
    )
  }

  if (error || !collection) {
    const failed = error === 'failed'
    return (
      <div className="max-w-[var(--maxw)] mx-auto px-[var(--pad)] py-[88px] text-center flex flex-col items-center">
        <h1 className="font-heading font-bold text-[clamp(24px,3vw,34px)] leading-[1.3] m-0 text-ink">
          {failed ? 'کالکشن نمایش داده نشد' : 'این کالکشن پیدا نشد'}
        </h1>
        {failed ? (
          <LoadError what="کالکشن" onRetry={() => setReload((n) => n + 1)} className="!pt-4" />
        ) : (
          <p className="m-0 mt-3 text-[15px] text-ink-2 leading-[1.8]">
            شاید نشانی تغییر کرده باشد؛ کالکشن‌های دیگر را ببینید.
          </p>
        )}
        <a href="/collections" className="text-plum underline mt-4 inline-block">
          بازگشت به کالکشن‌ها
        </a>
      </div>
    )
  }

  const col = collection

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'خانه', to: '/' },
          { label: LABELS.collections, to: '/collections' },
          { label: col.name_fa },
        ]}
      />

      <div className="max-w-[var(--maxw)] mx-auto px-[var(--pad)]">
        <PageIntro
          kicker="کالکشن"
          title={col.name_fa}
          description={col.description}
          meta={
            <span>
              {buyableCount > 0
                ? `${toFa(buyableCount)} محصول موجود در این کالکشن`
                : 'فعلاً محصولی از این کالکشن برای خرید موجود نیست'}
            </span>
          }
          aside={
            col.cover_image_url || products.some((p) => p.imageUrl) ? (
              <div className="flex gap-2 w-full md:w-[min(38vw,420px)]" aria-hidden>
                {col.cover_image_url ? (
                  <img
                    {...imgSet(col.cover_image_url, {
                      widths: [480, 840],
                      ratio: 16 / 10,
                      sizes: '420px',
                    })}
                    width={840}
                    height={525}
                    alt=""
                    fetchPriority="high"
                    decoding="async"
                    className="w-full aspect-[16/10] object-cover rounded-[var(--radius)]"
                  />
                ) : (
                  products
                    .filter((p) => p.imageUrl)
                    .slice(0, 3)
                    .map((p, i) => (
                      <img
                        key={p.id}
                        {...imgSet(p.imageUrl!, {
                          widths: [240, 480],
                          ratio: 3 / 4,
                          sizes: '140px',
                        })}
                        width={240}
                        height={320}
                        alt=""
                        decoding="async"
                        className={`flex-1 min-w-0 aspect-[3/4] object-cover rounded-[var(--radius)] ring-1 ring-rule ${i === 1 ? 'translate-y-4' : ''}`}
                      />
                    ))
                )}
              </div>
            ) : undefined
          }
        />
      </div>

      {/* ── Product grid section ── */}
      <section className="pt-8 md:pt-12 pb-2 px-[var(--pad)] max-w-[var(--maxw)] mx-auto">
        <h2 className="sr-only">محصولات این کالکشن</h2>

        {products.length > 1 && (
          <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="ترتیب محصولات">
            {(
              [
                ['default', 'پیشنهاد لوکسرا'],
                ['price-asc', 'ارزان‌ترین'],
                ['price-desc', 'گران‌ترین'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={sort === key}
                onClick={() => setSort(key)}
                className={`min-h-11 px-4 rounded-full text-[13.5px] border transition-colors ${
                  sort === key
                    ? 'bg-ink text-bg border-ink'
                    : 'bg-surface text-ink-2 border-rule hover:border-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {products.length > 0 ? (
          <div className={GRID_CLS}>
            {sortedProducts.map((p, i) => (
              // Priority (first-row) cards must paint at once for LCP; only the rest rise in.
              <div
                key={p.id}
                className={i < 4 ? undefined : 'animate-rise'}
                style={i < 4 ? undefined : { animationDelay: `${Math.min(i - 4, 3) * 60}ms` }}
              >
                <ProductCard product={p} onAdd={addItem} priority={i < 4} />
              </div>
            ))}
          </div>
        ) : (
          <div className="py-[88px] text-center text-muted font-body text-lg">
            <p>هنوز محصولی برای نمایش در این کالکشن نیست.</p>
            <a href="/collections" className="text-plum underline mt-4 inline-block">
              بازگشت به کالکشن‌ها
            </a>
          </div>
        )}
      </section>
    </>
  )
}

export default CollectionDetailPage
