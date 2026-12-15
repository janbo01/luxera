import type { FC } from 'react'
import CategoriesSection from './CategoriesSection'
import { HomeListsContext, type HomeInitialData } from './homeInitial'

interface HomeCategoriesProps {
  /** The category list with tile photos, fetched on the server (splitHomeLists). */
  lists?: HomeInitialData | null
}

/** The category tiles, right under the hero: the quickest way into the shop. */
const HomeCategories: FC<HomeCategoriesProps> = ({ lists }) => (
  <HomeListsContext.Provider value={lists}>
    <CategoriesSection />
  </HomeListsContext.Provider>
)

export default HomeCategories
