import { useCallback, useMemo, type FC } from 'react'
import { usePageMeta } from '../hooks/usePageMeta'
import { SITE_TITLE_TAG } from '../data/claims'
import ProductCarousel from '../components/home/ProductCarousel'
import { HomeListsContext, type HomeInitialData } from '../components/home/homeInitial'
import { adaptPool, homePicks, yaldaOn } from '../components/home/homePicks'
import YaldaTakeover from '../components/home/YaldaTakeover'
import EditorialFeature from '../components/home/EditorialFeature'
import { dropHeading } from '../utils/rails'
import { POOL_KEY } from '../utils/stock'
import type { Product } from '../types'

// Structured data for the home page is rendered once, on the server, in pages/index.astro.
interface HomePageProps {
  /** The trimmed product pool fetched during SSR (splitHomeLists in components/home/homePicks.ts). */
  lists?: HomeInitialData | null
}

/**
 * The pool-driven top of the home page: the seasonal edit, the editorial piece and what's new.
 * The hero, the trust strip, the category rails and the gift banner are rendered around it in
 * pages/index.astro, each hydrated only as much as it needs. Each rail skips pieces a rail
 * above it already shows, so no piece appears twice.
 */
const HomePage: FC<HomePageProps> = ({ lists }) => {
  usePageMeta({ title: SITE_TITLE_TAG })
  const seasonal = useMemo(() => yaldaOn(), [])

  const homePool = useMemo(() => adaptPool(lists?.carousels?.[POOL_KEY]), [lists])

  const selectNew = useCallback((pool: Product[]) => homePicks(pool, seasonal).rest, [seasonal])

  const featured = useMemo(() => homePicks(homePool, seasonal).lead, [homePool, seasonal])

  return (
    <HomeListsContext.Provider value={lists}>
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
    </HomeListsContext.Provider>
  )
}

export default HomePage
