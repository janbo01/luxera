import { apiFetch } from './client'
import { cachedFetch, invalidateCacheByPrefix } from './cache'
import { hasPrice } from '../utils/stock'
import { isRealSize } from '../utils/productChoice'
import type { Product } from '../types'

const TTL = {
  categories: 15 * 60 * 1000,
  colors: 15 * 60 * 1000,
  collections: 10 * 60 * 1000,
  product: 5 * 60 * 1000,
  products: 3 * 60 * 1000,
}

const BASE = import.meta.env.PUBLIC_PRODUCT_API as string

export interface ApiProduct {
  id: string
  title: string
  title_fa?: string
  title_en?: string
  short_description: string
  long_description: string
  price: string
  old_price?: string
  is_new: boolean
  is_sale: boolean
  brand_id: string
  category_id: string
  subcategory_id?: string
  image_url?: string
  seo_title?: string
  seo_description?: string
  seo_keywords?: string
  slug?: string
  created_at: string
  updated_at: string
  /** List endpoint extras (absent on other endpoints). */
  stock_count?: number
  rating?: number
  review_count?: number
  colors?: { id: string; name: string; hex_code?: string }[]
  /** Card extras for quick add (list + batch endpoints; optional until the API sends them):
   *  whether the piece has real sizes, how many variants are in stock, and the id of the
   *  only in-stock variant when there is exactly one. */
  has_sizes?: boolean
  variant_count?: number
  sole_variant_id?: string
}

export interface ApiProductImage {
  id: string
  product_id: string
  url: string
  position: number
  created_at: string
}

export interface ApiProductColor {
  id: string
  product_id: string
  name: string
  hex_code?: string
  created_at: string
}

export interface ApiProductSize {
  id: string
  product_id: string
  value: string
  sort_order: number
  created_at: string
}

export interface ApiProductVariant {
  id: string
  product_id: string
  color_id: string | null
  size_id: string | null
  quantity: number
  created_at: string
  updated_at: string
}

export interface ApiProductDetail extends ApiProduct {
  images: ApiProductImage[]
  colors: ApiProductColor[]
  sizes: ApiProductSize[]
  variants: ApiProductVariant[]
  highlights: string[]
  specs: string[][]
  rating: number
  review_count: number
}

export interface ApiProductsResponse {
  items: ApiProduct[]
  next_cursor: string
  limit: number
}

export interface ApiBatchItem {
  id: string
  title: string
  price: string
  old_price?: string
  image_url: string
  slug?: string
  stock_count?: number
  has_sizes?: boolean
  variant_count?: number
  sole_variant_id?: string
}

export interface ApiCategory {
  id: string
  name: string
  image_url?: string
  parent_id?: string
  created_at: string
  updated_at: string
}

export interface ApiCollection {
  id: string
  slug: string
  name_fa: string
  name_en?: string
  description?: string
  cover_image_url?: string
  tone: string
  badge?: string
  product_count: number
  created_at: string
  /** Up to three product photos for a card without a cover. Added server-side
   * (lib/ssr.ts) so the card's images are in the first HTML, not fetched later. */
  preview_images?: string[]
}

export interface ApiCollectionsResponse {
  items: ApiCollection[]
}

export interface ApiCollectionDetail {
  id: string
  slug: string
  name_fa: string
  name_en?: string
  description?: string
  cover_image_url?: string
  tone: string
  badge?: string
  products: ApiProduct[]
  created_at: string
}

export interface ApiCommentResponse {
  id: string
  product_id: string
  user_id: string
  content: string
  rating?: number
  created_at: string
  updated_at: string
}

export interface ApiCommentsResponse {
  items: ApiCommentResponse[]
  total: number
  limit: number
  offset: number
}

export interface ApiColor {
  id: string
  name: string
  hex_code?: string
  created_at: string
}

export interface ListProductsParams {
  q?: string
  categoryId?: string
  brandId?: string
  subcategoryId?: string
  colorIds?: string[]
  sort?: string
  limit?: number
  afterId?: string
}

export function adaptProduct(api: ApiProduct, categoryName?: string): Product {
  const price = parseFloat(api.price)
  // An old price at or below the price is bad data, not a discount: drop it everywhere.
  const rawOld = api.old_price ? parseFloat(api.old_price) : NaN
  const oldPrice = Number.isFinite(rawOld) && rawOld > price ? rawOld : null
  // Sale pieces show their percentage (ProductCard), never the bare word «تخفیف».
  const badge = api.is_new ? 'تازه' : null
  const badgeKind: 'new' | 'sale' | undefined = api.is_new ? 'new' : undefined

  const detail = api as ApiProductDetail
  const imageUrl = detail.images?.[0]?.url ?? api.image_url
  const imageUrlAlt = detail.images?.[1]?.url
  // Prefer the server's total (list endpoint); fall back to summing variants (detail endpoint).
  const stockCount =
    api.stock_count ??
    (detail.variants ? detail.variants.reduce((sum, v) => sum + v.quantity, 0) : undefined)
  const rating = api.rating && api.review_count ? api.rating : undefined
  const colors = api.colors?.map((c) => ({ id: c.id, name: c.name, hex: c.hex_code }))
  const choice = adaptChoiceFields(detail)

  return {
    id: api.id,
    slug: api.slug ?? undefined,
    fa: api.title_fa ?? api.title,
    en: api.title_en ?? api.title,
    cat: categoryName ?? '',
    catId: api.category_id,
    price,
    oldPrice,
    badge,
    badgeKind,
    illus: 'NecklaceB',
    illusAlt: 'NecklaceC',
    meta: [],
    imageUrl,
    imageUrlAlt,
    stockCount,
    rating,
    reviewCount: api.review_count || undefined,
    colors: colors?.length ? colors : undefined,
    createdAt: api.created_at || undefined,
    ...choice,
  }
}

/**
 * hasSizes / variantCount / soleVariantId (see utils/productChoice). List and batch rows carry
 * them as card extras; a detail row is worked out from its sizes and variants.
 */
export function adaptChoiceFields(
  api: Pick<ApiProduct, 'has_sizes' | 'variant_count' | 'sole_variant_id'> &
    Partial<Pick<ApiProductDetail, 'sizes' | 'variants'>>,
): Pick<Product, 'hasSizes' | 'variantCount' | 'soleVariantId'> {
  if (api.variants) {
    const inStock = api.variants.filter((v) => v.quantity > 0)
    return {
      hasSizes: (api.sizes ?? []).some((s) => isRealSize(s.value)),
      variantCount: inStock.length,
      soleVariantId: inStock.length === 1 ? inStock[0].id : undefined,
    }
  }
  return {
    hasSizes: api.has_sizes,
    variantCount: api.variant_count,
    soleVariantId: api.variant_count === 1 ? api.sole_variant_id || undefined : undefined,
  }
}

function buildProductsQS(params: ListProductsParams): string {
  const qs = new URLSearchParams()
  if (params.q) qs.set('q', params.q)
  if (params.categoryId) qs.set('category_id', params.categoryId)
  if (params.brandId) qs.set('brand_id', params.brandId)
  if (params.subcategoryId) qs.set('subcategory_id', params.subcategoryId)
  if (params.colorIds?.length) params.colorIds.forEach((id) => qs.append('color_id', id))
  if (params.sort) qs.set('sort', params.sort)
  if (params.limit) qs.set('limit', String(params.limit))
  if (params.afterId) qs.set('after_id', params.afterId)
  return qs.toString()
}

export async function listProducts(
  params: ListProductsParams = {},
): Promise<{ items: ApiProduct[]; nextCursor: string }> {
  const qs = buildProductsQS(params)
  const url = `${BASE}/products${qs ? '?' + qs : ''}`
  return cachedFetch(
    `products:${qs}`,
    async () => {
      const res = await apiFetch<ApiProductsResponse>(url)
      return { items: (res.items ?? []).filter(hasPrice), nextCursor: res.next_cursor ?? '' }
    },
    TTL.products,
  )
}

export async function getProduct(id: string): Promise<ApiProductDetail> {
  return cachedFetch(
    `product:${id}`,
    () => apiFetch<ApiProductDetail>(`${BASE}/products/${id}`),
    TTL.product,
  )
}

export async function batchProducts(ids: string[]): Promise<ApiBatchItem[]> {
  if (!ids.length) return []
  const url = `${BASE}/products/batch?ids=${ids.join(',')}`
  const res = await apiFetch<{ items: ApiBatchItem[] }>(url)
  return res.items ?? []
}

export async function listColors(): Promise<ApiColor[]> {
  return cachedFetch(
    'colors',
    async () => {
      const res = await apiFetch<ApiColor[]>(`${BASE}/colors`)
      return Array.isArray(res) ? res : []
    },
    TTL.colors,
  )
}

export async function listCategories(): Promise<ApiCategory[]> {
  return cachedFetch(
    'categories',
    async () => {
      const res = await apiFetch<ApiCategory[]>(`${BASE}/categories`)
      return Array.isArray(res) ? res : []
    },
    TTL.categories,
  )
}

export async function listCollections(): Promise<ApiCollection[]> {
  return cachedFetch(
    'collections',
    async () => {
      const res = await apiFetch<ApiCollectionsResponse>(`${BASE}/collections`)
      return res.items ?? []
    },
    TTL.collections,
  )
}

export async function getCollectionBySlug(slug: string): Promise<ApiCollectionDetail> {
  return cachedFetch(
    `collection:${slug}`,
    async () => {
      const col = await apiFetch<ApiCollectionDetail>(`${BASE}/collections/${slug}`)
      return { ...col, products: (col.products ?? []).filter(hasPrice) }
    },
    TTL.product,
  )
}

export { invalidateCacheByPrefix }

export async function listComments(
  productId: string,
  params: { limit?: number; offset?: number } = {},
): Promise<ApiCommentsResponse> {
  const qs = new URLSearchParams()
  if (params.limit) qs.set('limit', String(params.limit))
  if (params.offset) qs.set('offset', String(params.offset))
  const query = qs.toString()
  return apiFetch<ApiCommentsResponse>(
    `${BASE}/products/${productId}/comments${query ? '?' + query : ''}`,
  )
}

export async function createComment(
  productId: string,
  content: string,
  rating?: number,
): Promise<ApiCommentResponse> {
  return apiFetch<ApiCommentResponse>(`${BASE}/products/${productId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ content, ...(rating !== undefined ? { rating } : {}) }),
  })
}

/** The colour / size the shopper picked, so the shop knows which option to restock. */
export interface StockNotifyOption {
  colorId?: string
  sizeId?: string
}

export async function subscribeStockNotification(
  productId: string,
  phone: string,
  option: StockNotifyOption = {},
): Promise<void> {
  await apiFetch(`${BASE}/products/${productId}/notify`, {
    method: 'POST',
    body: JSON.stringify({ phone, color_id: option.colorId, size_id: option.sizeId }),
  })
}
