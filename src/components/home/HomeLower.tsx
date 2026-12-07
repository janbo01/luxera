import { useMemo, type FC } from 'react'
import CategoriesSection from './CategoriesSection'
import CategoryTabs from './CategoryTabs'
import { HomeListsContext, type HomeInitialData } from './homeInitial'
import { yaldaOn } from './homePicks'

interface HomeLowerProps {
  /** Category tiles and the per-category rows, trimmed on the server (splitHomeLists). */
  lists?: HomeInitialData | null
  /** What the rails above show with the Yalda edit running (`seasonal`) and without (`plain`). */
  exclude?: { seasonal: string[]; plain: string[] }
}

/**
 * The below-the-fold half of the home page — category tiles and the tabbed category rail.
 * Its own island (client:visible in pages/index.astro), so phones hydrate it only on scroll.
 */
const HomeLower: FC<HomeLowerProps> = ({ lists, exclude }) => {
  // Same clock as HomePage decides which list applies, so a piece in the rails above never
  // repeats here, even when the Yalda edit switches off between the server render and now.
  const excludeSet = useMemo(
    () => new Set((yaldaOn() ? exclude?.seasonal : exclude?.plain) ?? []),
    [exclude],
  )
  return (
    <HomeListsContext.Provider value={lists}>
      <CategoriesSection />
      <CategoryTabs exclude={excludeSet} />
    </HomeListsContext.Provider>
  )
}

export default HomeLower
