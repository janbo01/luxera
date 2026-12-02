import { usePageMeta } from '../hooks/usePageMeta'
import { useState, useEffect, useCallback, useRef, type FC } from 'react'
import Breadcrumb from '../components/shared/Breadcrumb'
import { CATEGORIES } from '../data/categories'
import { SIZE_GUIDES } from '../data/sizeGuides'
import Gallery from '../components/product/Gallery'
import InfoPanel from '../components/product/InfoPanel'
import Tabs from '../components/product/Tabs'
import Reviews from '../components/product/Reviews'
import Related from '../components/product/Related'
import CompleteTheLook from '../components/product/CompleteTheLook'
import RecentlyViewed from '../components/product/RecentlyViewed'
import SizeGuideModal from '../components/product/SizeGuideModal'
import { useCartStore } from '../store/cartStore'
import { useRecentStore } from '../store/recentStore'
import { getProduct, adaptProduct, type ApiProductDetail } from '../api/product'
import { productSeoTitle, productSeoDescription } from '../lib/productSeo'
import type { ServerInitialData } from '../context/initialData'
import type { ProductDetail } from '../types'

interface ProductPageProps {
  id: string
  initialData?: ServerInitialData
}

declare global {
  interface Window {
    __PRODUCT_INITIAL__?: ApiProductDetail
  }
}

function adaptDetail(api: ApiProductDetail): ProductDetail {
  const base = adaptProduct(api)
  return {
    ...base,
    rating: api.rating ?? 0,
    reviewCount: api.review_count ?? 0,
    description: api.long_description ?? api.short_description ?? '',
    shortDescription: api.short_description ?? '',
    highlights: api.highlights ?? [],
    specs: (api.specs ?? []).map((row) => [row[0] ?? '', row[1] ?? ''] as [string, string]),
    stockCount: 0,
    imageUrl: api.images?.[0]?.url,
    imageUrlAlt: api.images?.[1]?.url,
  }
}

function matchesProduct(product: ApiProductDetail, idOrSlug: string): boolean {
  return product.id === idOrSlug || product.slug === idOrSlug
}

function getInitialApiDetail(
  id: string | undefined,
  serverProduct: unknown,
): ApiProductDetail | null {
  if (!id) return null
  // SSR path: data provided via React context
  if (
    serverProduct &&
    typeof serverProduct === 'object' &&
    matchesProduct(serverProduct as ApiProductDetail, id)
  ) {
    return serverProduct as ApiProductDetail
  }
  // Client path: data injected as window variable by server
  if (
    typeof window !== 'undefined' &&
    window.__PRODUCT_INITIAL__ &&
    matchesProduct(window.__PRODUCT_INITIAL__, id)
  ) {
    return window.__PRODUCT_INITIAL__
  }
  return null
}

const ProductPage: FC<ProductPageProps> = ({ id, initialData }) => {
  const addItem = useCartStore((s) => s.addItem)
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)
  const handleSizeGuide = useCallback(() => setSizeGuideOpen(true), [])
  const handleCloseSizeGuide = useCallback(() => setSizeGuideOpen(false), [])

  const { product: serverProduct, productCategorySlug } = initialData ?? {}
  const initialApiDetail = getInitialApiDetail(id, serverProduct)

  // Initialise from server-provided data so SSR and first client render match
  const [product, setProduct] = useState<ProductDetail | null>(() =>
    initialApiDetail ? adaptDetail(initialApiDetail) : null,
  )
  const [apiDetail, setApiDetail] = useState<ApiProductDetail | null>(() => initialApiDetail)
  const [loading, setLoading] = useState(!initialApiDetail)
  const [error, setError] = useState('')

  // Track which id/slug was seeded by the server so we skip the initial fetch
  const seededIdRef = useRef<string | null>(
    initialApiDetail ? (initialApiDetail.slug ?? initialApiDetail.id) : null,
  )

  usePageMeta({
    title: apiDetail ? productSeoTitle(apiDetail) : product?.fa || 'محصول',
    description:
      (apiDetail && productSeoDescription(apiDetail)) || product?.description || undefined,
    keywords: apiDetail?.seo_keywords || undefined,
    canonical: id ? `/product/${apiDetail?.slug ?? id}` : undefined,
    ogImage: apiDetail?.images?.[0]?.url,
    ogType: 'product',
  })

  // Remember this product for the "recently viewed" strip.
  const recordRecent = useRecentStore((s) => s.add)
  useEffect(() => {
    if (product) recordRecent(product)
  }, [product, recordRecent])

  useEffect(() => {
    if (!id) return
    // Skip the first fetch when the server already seeded this product's data
    if (seededIdRef.current === id) {
      seededIdRef.current = null
      return
    }
    void (async () => {
      setLoading(true)
      setError('')
      try {
        const detail = await getProduct(id)
        setApiDetail(detail)
        setProduct(adaptDetail(detail))
      } catch (e) {
        setError((e as { message?: string })?.message ?? 'خطا در بارگذاری محصول')
      } finally {
        setLoading(false)
      }
    })()
  }, [id])

  if (loading) {
    return (
      <div className="page-center">
        <span className="spinner" />
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="page-center">
        <p>{error || 'محصول یافت نشد'}</p>
        <a href="/">بازگشت به خانه</a>
      </div>
    )
  }

  const category =
    CATEGORIES.find((c) => c.id === productCategorySlug) ??
    (product.cat ? CATEGORIES.find((c) => c.fa === product.cat) : undefined)
  const sizeGuide = category ? SIZE_GUIDES[category.id] : undefined
  // Same rule as the buy box: stock lives on variants, so none in stock means sold.
  const soldOut = !apiDetail?.variants?.some((v) => v.quantity > 0)

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'خانه', to: '/' },
          category
            ? { label: category.fa, to: `/category/${category.id}` }
            : { label: 'تازه‌ترین‌ها', to: '/category/new' },
          { label: product.fa },
        ]}
      />
      {/* Sold out: the "similar pieces" row follows directly, and brings its own top padding. */}
      <section
        className={`px-[var(--pad)] max-w-[var(--maxw)] mx-auto pt-2 ${soldOut ? 'pb-0' : 'pb-20'}`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-[52%_1fr] gap-8 lg:gap-12 items-start">
          <Gallery images={apiDetail?.images} productName={product.fa} />
          <InfoPanel
            product={product.cat || !category ? product : { ...product, cat: category.fa }}
            apiColors={apiDetail?.colors}
            apiSizes={apiDetail?.sizes}
            apiVariants={apiDetail?.variants}
            onAdd={addItem}
            onSizeGuide={sizeGuide ? handleSizeGuide : undefined}
          />
        </div>
      </section>
      {/* A sold piece keeps its page (and its search ranking); what's buyable comes first. */}
      {soldOut && <Related categoryId={product.catId} excludeId={apiDetail?.id ?? id} soldOut />}
      <Tabs product={product} />
      <Reviews
        productId={apiDetail?.id ?? id!}
        rating={product.rating}
        reviewCount={product.reviewCount}
      />
      <CompleteTheLook categoryId={product.catId} excludeId={apiDetail?.id ?? id} />
      {!soldOut && <Related categoryId={product.catId} excludeId={apiDetail?.id ?? id} />}
      <RecentlyViewed excludeId={apiDetail?.id ?? id} />
      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={handleCloseSizeGuide}
        guide={sizeGuide}
        showNeck={category?.id === 'necklaces'}
      />
    </>
  )
}

export default ProductPage
