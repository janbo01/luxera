import { useMemo, type FC } from 'react'
import CategoriesSection from './CategoriesSection'
import CategoryTabs from './CategoryTabs'
import { HomeListsContext, type HomeInitialData } from './homeInitial'

interface HomeLowerProps {
  /** Category tiles and the per-category rows, trimmed on the server (splitHomeLists). */
  lists?: HomeInitialData | null
  /** Pieces the rails above already show; only used if a row has to be fetched here. */
  exclude?: string[]
}

/**
 * The below-the-fold half of the home page — category tiles and the tabbed category rail.
 * Its own island (client:visible in pages/index.astro), so phones hydrate it only on scroll.
 */
const HomeLower: FC<HomeLowerProps> = ({ lists, exclude }) => {
  const excludeSet = useMemo(() => new Set(exclude ?? []), [exclude])
  return (
    <HomeListsContext.Provider value={lists}>
      <CategoriesSection />
      <CategoryTabs exclude={excludeSet} />
    </HomeListsContext.Provider>
  )
}

export default HomeLower
