import type { ApiBlogPost, ApiBlogPostList } from '../api/blog'

export interface ServerInitialData {
  product?: unknown
  productComments?: unknown
  /** Total comments for `product`; set only when the server's comments request succeeded. */
  productCommentsTotal?: number
  /** Local category slug (/category/<slug>) of `product`, or null when it has none. */
  productCategorySlug?: string | null
  collection?: unknown
  collections?: unknown
  categoryProducts?: unknown
  categoryResolvedId?: string | null
  categoryColors?: unknown
  blogPost?: ApiBlogPost
  blogList?: ApiBlogPostList
}
