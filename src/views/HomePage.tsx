import { useCallback, useMemo, type FC } from 'react'
import type { ApiBanner } from '../api/store'
import { adaptProduct, type ApiProduct } from '../api/product'
import { usePageMeta } from '../hooks/usePageMeta'
import { SITE_TITLE_TAG } from '../data/claims'
import { deadlineLine, occasionDeadline } from '../data/occasions'
import Hero from '../components/home/Hero'
import CategoriesSection from '../components/home/CategoriesSection'
import ProductCarousel from '../components/home/ProductCarousel'
import TrustStrip from '../components/home/TrustStrip'
import CategoryTabs from '../components/home/CategoryTabs'
import GiftBanner from '../components/home/GiftBanner'
import RecentlyViewed from '../components/product/RecentlyViewed'
import { HomeListsContext, type HomeInitialData } from '../components/home/homeInitial'
import YaldaTakeover from '../components/home/YaldaTakeover'
import EditorialFeature from '../components/home/EditorialFeature'
import { dropHeading, featureSplit, yaldaEdit } from '../utils/rails'
import { isSoldOut, POOL_KEY } from '../utils/stock'
import type { Product } from '../types'

const yaldaOn = () => {
  const d = occasionDeadline('yalda')
  return !!(d && deadlineLine(d))
}

// Structured data for the home page is rendered once, on the server, in pages/index.astro.
interface HomePageProps {
  banners?: ApiBanner[]
  /** Rails and category tiles fetched during SSR (see homeInitial.ts). */
  lists?: HomeInitialData | null
}

/**
 * Hero, promises, the seasonal edit, what's new, categories, a rail per category, gifts.
 * Each rail skips pieces a rail above it already shows, so no piece appears twice.
 */
const HomePage: FC<HomePageProps> = ({ banners, lists }) => {
  usePageMeta({ title: SITE_TITLE_TAG })
  const seasonal = useMemo(() => yaldaOn(), [])

  const homePool = useMemo(
    () =>
      (lists?.carousels?.[POOL_KEY] ?? [])
        .map((p) => adaptProduct(p as ApiProduct))
        .filter((p) => !isSoldOut(p)),
    [lists],
  )

  const selectNew = useCallback(
    (pool: Product[]) => {
      const taken = new Set(seasonal ? yaldaEdit(pool).map((p) => p.id) : [])
      return featureSplit(pool, taken).rest
    },
    [seasonal],
  )

  const featured = useMemo(() => {
    const taken = new Set(seasonal ? yaldaEdit(homePool).map((p) => p.id) : [])
    return featureSplit(homePool, taken).lead
  }, [homePool, seasonal])

  // Same picks as the rails above, from the server's pool; the category rail skips them.
  const shownAbove = useMemo(() => {
    const taken = new Set(seasonal ? yaldaEdit(homePool).map((p) => p.id) : [])
    const { lead, rest } = featureSplit(homePool, taken)
    return new Set([...taken, ...rest.map((p) => p.id), ...(lead ? [lead.id] : [])])
  }, [homePool, seasonal])

  return (
    <HomeListsContext.Provider value={lists}>
      <Hero banners={banners} />
      <TrustStrip />
      {/* First paint waits for this (BaseLayout foldId): hero and trust strip land whole. */}
      <div id="lx-fold" hidden />
      <YaldaTakeover />
      {featured ? <EditorialFeature product={featured} /> : null}
      {/* Products first: this week's drop sits right under the hero, then the categories. */}
      <ProductCarousel
        sectionId="new"
        band
        select={selectNew}
        kicker={(products) => dropHeading(products).kicker}
        title={(products) => dropHeading(products).title}
        link="/category/new"
      />
      <CategoriesSection />
      {/* Returning visitors pick up where they left off, right after what's new. */}
      <RecentlyViewed min={3} />
      <CategoryTabs exclude={shownAbove} />
      <GiftBanner />
    </HomeListsContext.Provider>
  )
}

export default HomePage
