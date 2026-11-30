import { type FC } from 'react'
import type { ApiBanner } from '../api/store'
import { usePageMeta } from '../hooks/usePageMeta'
import { SITE_TITLE_TAG } from '../data/claims'
import Hero from '../components/home/Hero'
import CategoriesSection from '../components/home/CategoriesSection'
import ProductCarousel from '../components/home/ProductCarousel'
import TrustStrip from '../components/home/TrustStrip'
import CollectionSpotlight from '../components/home/CollectionSpotlight'
import CategoryTabs from '../components/home/CategoryTabs'
import GiftBanner from '../components/home/GiftBanner'
import RecentlyViewed from '../components/product/RecentlyViewed'
import { HomeListsContext, type HomeInitialData } from '../components/home/homeInitial'
import YaldaTakeover from '../components/home/YaldaTakeover'
import { dropHeading, oneOffs, weeklyDrop } from '../utils/rails'
import type { Product } from '../types'

const dropItems = (pool: Product[]) => weeklyDrop(pool).items

// Structured data for the home page is rendered once, on the server, in pages/index.astro.
interface HomePageProps {
  banners?: ApiBanner[]
  /** Rails, category tiles and spotlight fetched during SSR (see homeInitial.ts). */
  lists?: HomeInitialData | null
}

const HomePage: FC<HomePageProps> = ({ banners, lists }) => {
  usePageMeta({ title: SITE_TITLE_TAG })
  return (
    <HomeListsContext.Provider value={lists}>
      <Hero banners={banners} />
      <TrustStrip />
      {/* First paint waits for this (BaseLayout foldId): hero and trust strip land whole. */}
      <div id="lx-fold" hidden />
      <YaldaTakeover />
      {/* Products first: this week's drop sits right under the hero, then the categories. */}
      <ProductCarousel
        sectionId="new"
        band
        select={dropItems}
        kicker={(products) => dropHeading(products).kicker}
        title={(products) => dropHeading(products).title}
        link="/category/new"
      />
      <CategoriesSection />
      {/* Returning visitors pick up where they left off, right after what's new. */}
      <RecentlyViewed min={3} />
      <ProductCarousel
        sectionId="oneoff"
        select={oneOffs}
        kicker="از هر کدام فقط ۱ عدد باقی مانده"
        title={
          <>
            آخرین <em>موجودی‌ها</em>
          </>
        }
      />
      <CollectionSpotlight />
      <CategoryTabs />
      <GiftBanner />
    </HomeListsContext.Provider>
  )
}

export default HomePage
