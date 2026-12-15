import { useEffect, useState, useMemo, memo, type FC } from 'react'

import { CATEGORIES } from '../../data/categories'
import SectionHeader from '../shared/SectionHeader'
import { listCategories, type ApiCategory } from '../../api/product'
import Icon from '../icons/Icon'
import { useHomeLists } from './homeInitial'
import { imgSet } from '../../utils/cdnImage'

// Fallback fills (shown only while a category has no image) — all theme tokens,
// so they follow the colours chosen in the admin panel.
const CAT_BG: Record<string, string> = {
  necklaces: 'bg-[linear-gradient(155deg,var(--color-copper)_0%,var(--color-copper-dark)_100%)]',
  bracelets: 'bg-[linear-gradient(155deg,var(--color-ink-2)_0%,var(--color-ink)_100%)]',
  rings: 'bg-[linear-gradient(155deg,var(--color-copper-2)_0%,var(--color-ink)_100%)]',
  earrings: 'bg-[linear-gradient(155deg,var(--color-plum)_0%,var(--color-plum-dark)_100%)]',
  sets: 'bg-[linear-gradient(155deg,var(--color-plum-dark)_0%,var(--color-ink)_100%)]',
}

const VISIBLE_CATS = CATEGORIES.filter((c) => !['bridal', 'new', 'mens'].includes(c.id))

const CategoriesSection: FC = () => {
  const [fetchedCats, setFetchedCats] = useState<ApiCategory[] | null>(null)

  // Server-fetched (props → context), so SSR already renders the tile photos.
  const injected = useHomeLists()?.categories
  const hasInjected = !!injected?.length

  const apiCats = useMemo<ApiCategory[]>(() => {
    if (fetchedCats) return fetchedCats
    if (injected?.length) return injected as ApiCategory[]
    return []
  }, [fetchedCats, injected])

  useEffect(() => {
    if (hasInjected) return
    listCategories()
      .then(setFetchedCats)
      .catch(() => {})
  }, [hasInjected])

  const apiByName = useMemo(() => new Map(apiCats.map((c) => [c.name, c])), [apiCats])

  return (
    <section className="page-section page-section--compact" aria-labelledby="home-cats">
      <SectionHeader id="home-cats" title="خرید بر اساس دسته" />

      {/* One even row: a swipeable strip on phones, five equal tiles from md up. */}
      <div className="flex gap-3 overflow-x-auto scrollbar-none snap-x snap-mandatory -mx-[var(--pad)] px-[var(--pad)] scroll-px-[var(--pad)] md:grid md:grid-cols-5 md:gap-4 md:overflow-visible md:m-0 md:p-0">
        {VISIBLE_CATS.map((cat) => {
          const imgSrc = apiByName.get(cat.fa)?.image_url
          const bg = CAT_BG[cat.id] ?? 'bg-plum'
          return (
            <a
              key={cat.id}
              href={`/category/${cat.id}`}
              className="group flex flex-col gap-2.5 shrink-0 max-md:w-[36vw] max-md:max-w-[160px] max-md:snap-start rounded-[var(--radius)] focus-visible:outline-2 focus-visible:outline-plum focus-visible:outline-offset-4"
            >
              <span
                className={`relative block aspect-[4/5] rounded-[var(--radius)] overflow-hidden isolate ${bg}`}
              >
                {imgSrc ? (
                  <img
                    {...imgSet(imgSrc, {
                      widths: [240, 320, 400, 480, 640],
                      ratio: 0.8,
                      sizes: '(max-width: 767px) 36vw, (max-width: 1480px) 19vw, 280px',
                    })}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-[var(--dur-panel)] ease-[var(--ease-lux)] group-hover:scale-[1.04]"
                    width={280}
                    height={350}
                  />
                ) : null}
              </span>
              <span className="flex items-center justify-center gap-1.5 text-[15px] font-medium text-ink transition-colors duration-[var(--dur-fast)] group-hover:text-plum">
                {cat.fa}
                <Icon
                  name="arrow-left"
                  size={13}
                  className="opacity-0 -translate-x-0 transition-all duration-[var(--dur-fast)] group-hover:opacity-100 group-hover:-translate-x-0.5 max-md:hidden"
                />
              </span>
            </a>
          )
        })}
      </div>
    </section>
  )
}

export default memo(CategoriesSection)
