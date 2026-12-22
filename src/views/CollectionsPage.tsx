import { usePageMeta } from '../hooks/usePageMeta'
import { useEffect, useState, useRef, type FC } from 'react'
import Breadcrumb from '../components/shared/Breadcrumb'
import { toFa } from '../utils/format'
import { listCollections, getCollectionBySlug, type ApiCollection } from '../api/product'
import PageIntro from '../components/shared/PageIntro'
import { BTN_CLS } from '../components/ui/Button'
import Icon from '../components/icons/Icon'
import { toneStyle, toneClass } from '../utils/toneStyle'
import { imgSet } from '../utils/cdnImage'
import LoadError from '../components/shared/LoadError'
import { COLLECTIONS_DESCRIPTION } from '../data/storeCopy'
import { LABELS, PAGE_TITLES } from '../data/navigation'
import type { ServerInitialData } from '../context/initialData'

declare global {
  interface Window {
    __COLLECTIONS_INITIAL__?: ApiCollection[]
  }
}

function getInitialCollections(serverCollections: unknown): ApiCollection[] | null {
  if (Array.isArray(serverCollections) && serverCollections.length > 0) {
    return serverCollections as ApiCollection[]
  }
  if (typeof window !== 'undefined' && Array.isArray(window.__COLLECTIONS_INITIAL__)) {
    return window.__COLLECTIONS_INITIAL__
  }
  return null
}

interface CollectionsPageProps {
  initialData?: ServerInitialData
}

const CollectionsPage: FC<CollectionsPageProps> = ({ initialData }) => {
  usePageMeta({ title: PAGE_TITLES.collections, description: COLLECTIONS_DESCRIPTION })

  const { collections: serverCollections } = initialData ?? {}
  const initial = getInitialCollections(serverCollections)

  const [collections, setCollections] = useState<ApiCollection[]>(() => initial ?? [])
  const [loading, setLoading] = useState(!initial)
  // A failed request reads as an error with a retry, never as "no collections".
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const seededRef = useRef(!!initial)

  useEffect(() => {
    if (seededRef.current) {
      seededRef.current = false
      return
    }
    let cancelled = false
    listCollections()
      .then((list) => {
        if (cancelled) return
        setCollections(list)
        setLoadFailed(false)
      })
      .catch(() => !cancelled && setLoadFailed(true))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const retry = () => {
    setLoadFailed(false)
    setLoading(true)
    setReloadKey((k) => k + 1)
  }

  return (
    <>
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: LABELS.collections }]} />

      <div className="max-w-[var(--maxw)] mx-auto px-[var(--pad)] pb-12">
        <PageIntro
          kicker={LABELS.collections}
          title={
            <>
              کالکشن‌های <em>منتخب</em> جواهرات لوکسرا
            </>
          }
          description="در هر کالکشن، زیورآلاتی با طرح و رنگ هماهنگ کنار هم گذاشته‌ایم تا برای خودتان یا برای هدیه راحت‌تر انتخاب کنید."
          meta={
            !loading && collections.length > 1 ? (
              <span>{toFa(collections.length)} کالکشن</span>
            ) : undefined
          }
        />

        <h2 className="sr-only">کالکشن‌های لوکسرا</h2>
        <div className="mt-8 md:mt-12">
          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-10">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-[4/3] bg-plate rounded-[var(--radius)]" />
                  <div className="h-5 bg-plate rounded w-1/2 mt-4" />
                  <div className="h-4 bg-plate rounded w-1/4 mt-2" />
                </div>
              ))}
            </div>
          ) : loadFailed ? (
            <LoadError what="کالکشن‌ها" onRetry={retry} className="py-20" />
          ) : collections.length === 0 ? (
            <p className="text-center text-muted py-20">فعلاً کالکشنی برای نمایش نیست.</p>
          ) : (
            <div
              className={
                collections.length === 1
                  ? 'grid'
                  : `grid sm:grid-cols-2 gap-x-5 gap-y-10 ${collections.length > 2 ? 'lg:grid-cols-3' : ''}`
              }
            >
              {collections.map((col, i) => (
                <CollectionCard
                  key={col.slug}
                  col={col}
                  index={i}
                  featured={collections.length === 1}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

interface CollectionCardProps {
  col: ApiCollection
  index: number
  /** The only collection: laid out wide (photo beside the text) so it doesn't sit in
      one column of an otherwise empty grid. */
  featured?: boolean
}

// Without a cover image, the card previews the collection's own products as a
// 1 + 2 mosaic — fetched lazily per card, so the list itself stays one request.
const CollectionCard: FC<CollectionCardProps> = ({ col, index, featured = false }) => {
  // The server sends preview_images for the first page load, so the mosaic (often the
  // page's largest image) is in the initial HTML and can be fetched at high priority.
  const [previews, setPreviews] = useState<string[]>(() => col.preview_images ?? [])

  useEffect(() => {
    if (col.cover_image_url || col.preview_images) return
    let cancelled = false
    getCollectionBySlug(col.slug)
      .then((d) => {
        if (cancelled) return
        setPreviews(
          d.products
            .map((p) => p.image_url)
            .filter((u): u is string => !!u)
            .slice(0, 3),
        )
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [col.slug, col.cover_image_url, col.preview_images])

  const eager = index < 3

  return (
    <a
      href={`/collections/${col.slug}`}
      // First-screen cards carry the LCP image, so they paint immediately; only later ones rise in.
      className={`group flex flex-col${featured ? ' md:grid md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:gap-x-12 md:items-center' : ''}${eager ? '' : ' animate-rise'}`}
      style={eager ? undefined : { animationDelay: `${Math.min(index - 3, 3) * 80}ms` }}
    >
      <div
        className={[
          'relative aspect-[4/3] rounded-[var(--radius)] overflow-hidden ring-1 ring-inset ring-rule transition-shadow duration-[var(--dur-fast)] group-hover:shadow-[var(--shadow-lift)]',
          toneClass(col.tone, 'coll-card'),
        ].join(' ')}
        style={toneStyle(col.tone)}
      >
        {col.cover_image_url ? (
          <img
            {...imgSet(col.cover_image_url, {
              widths: [480, 640, 960],
              ratio: 4 / 3,
              sizes: featured
                ? '(max-width: 768px) 100vw, 55vw'
                : '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
            })}
            width={960}
            height={720}
            alt=""
            loading={eager ? 'eager' : 'lazy'}
            fetchPriority={index === 0 ? 'high' : 'auto'}
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-[var(--dur-panel)] ease-[var(--ease-lux)] group-hover:scale-[1.04]"
          />
        ) : previews.length > 0 ? (
          <div
            className={`absolute inset-1.5 grid gap-1.5 ${previews.length > 1 ? 'grid-cols-[1.6fr_1fr] grid-rows-2' : ''}`}
          >
            {previews.map((src, i) => (
              <div
                key={src}
                className={`relative overflow-hidden rounded-sm bg-bg-2 ${i === 0 && previews.length > 1 ? 'row-span-2' : ''} ${previews.length === 2 && i === 1 ? 'row-span-2' : ''}`}
              >
                <img
                  {...imgSet(src, {
                    widths: [240, 480, 640],
                    ratio: 1,
                    sizes: featured
                      ? '(max-width: 768px) 60vw, 35vw'
                      : '(max-width: 640px) 60vw, 25vw',
                  })}
                  width={640}
                  height={640}
                  alt=""
                  loading={eager ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 && i === 0 ? 'high' : 'auto'}
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-[var(--dur-panel)] ease-[var(--ease-lux)] group-hover:scale-[1.05]"
                />
              </div>
            ))}
          </div>
        ) : (
          <span
            className="absolute inset-0 grid place-items-center font-heading font-bold leading-none select-none opacity-20 text-[clamp(96px,12vw,160px)]"
            aria-hidden
          >
            {col.name_fa.charAt(0)}
          </span>
        )}

        {col.badge && (
          <span className="absolute top-3 end-3 z-10 text-[12.5px] font-medium leading-none bg-surface/90 text-ink backdrop-blur-[6px] rounded-full px-3 py-1.5 shadow-[var(--shadow-soft)]">
            {col.badge}
          </span>
        )}
      </div>

      <div
        className={`flex items-start pt-4 ${featured ? 'flex-col gap-5 md:gap-6 md:pt-0' : 'justify-between gap-3'}`}
      >
        <div className="min-w-0">
          <h3
            className={`${featured ? 't-h2' : 't-h3'} m-0 text-ink transition-colors duration-[var(--dur-fast)] group-hover:text-plum`}
          >
            {col.name_fa}
          </h3>
          {/* No piece count: the list API's product_count includes sold-out pieces, so it
              promised more than a shopper could buy. */}
          {col.description ? (
            <p
              className={
                featured
                  ? 'text-[15px] leading-[1.9] text-ink-2 m-0 mt-3 max-w-[48ch] line-clamp-3'
                  : 'text-[13px] text-muted m-0 mt-1 line-clamp-1'
              }
            >
              {col.description}
            </p>
          ) : null}
        </div>
        {featured ? (
          <span className={BTN_CLS}>
            دیدن کالکشن
            <span className="arr">
              <Icon name="arrow-left" size={16} />
            </span>
          </span>
        ) : (
          <span
            className="shrink-0 mt-1 w-11 h-11 rounded-full border border-rule bg-surface grid place-items-center text-ink transition duration-[var(--dur-fast)] group-hover:bg-ink group-hover:text-bg group-hover:border-ink group-hover:-translate-x-1"
            aria-hidden
          >
            <Icon name="arrow-left" size={16} />
          </span>
        )}
      </div>
    </a>
  )
}

export default CollectionsPage
