import { useCallback, useMemo, type FC } from 'react'
import { usePageMeta } from '../hooks/usePageMeta'
import { SITE_TITLE_TAG } from '../data/claims'
import ProductCarousel from '../components/home/ProductCarousel'
import { HomeListsContext, type HomeInitialData } from '../components/home/homeInitial'
import { homePicks, yaldaOn } from '../components/home/homePicks'
import YaldaTakeover from '../components/home/YaldaTakeover'
import { dropHeading } from '../utils/rails'
import type { Product } from '../types'

// Structured data for the home page is rendered once, on the server, in pages/index.astro.
interface HomePageProps {
  /** The trimmed product pool fetched during SSR (splitHomeLists in components/home/homePicks.ts). */
  lists?: HomeInitialData | null
}

/**
 * The pool-driven middle of the home page: the seasonal edit and what's new.
 * The hero, the category tiles, the gift banner and the journal are rendered around it in
 * pages/index.astro, each hydrated only as much as it needs. Each rail skips pieces a rail
 * above it already shows, so no piece appears twice.
 */
const HomePage: FC<HomePageProps> = ({ lists }) => {
  usePageMeta({ title: SITE_TITLE_TAG })
  const seasonal = useMemo(() => yaldaOn(), [])

  // The design has no single-product feature block: its piece leads the new-arrivals row.
  const selectNew = useCallback(
    (pool: Product[]) => {
      const { lead, rest } = homePicks(pool, seasonal)
      return lead ? [lead, ...rest] : rest
    },
    [seasonal],
  )

  return (
    <HomeListsContext.Provider value={lists}>
      <YaldaTakeover />
      {/* Products first: this week's drop sits right under the hero, then the categories. */}
      <ProductCarousel
        sectionId="new"
        select={selectNew}
        kicker={(products) => dropHeading(products).kicker}
        title={(products) => dropHeading(products).title}
        link="/category/new"
      />
    </HomeListsContext.Provider>
  )
}

export default HomePage
