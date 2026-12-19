import { useState, useEffect, useMemo, memo, type FC } from 'react'

import SectionHeader from '../shared/SectionHeader'
import ViewAllLink from '../shared/ViewAllLink'
import { useCartStore } from '../../store/cartStore'
import { listProducts, adaptProduct, type ApiProduct } from '../../api/product'
import ProductCard from './ProductCard'
import { isApiSoldOut } from '../../utils/stock'
import type { Product } from '../../types'

interface RelatedProps {
  categoryId?: string
  /** Local slug of that category, for «همه‌ی …»; the newest list when unknown. */
  categorySlug?: string
  categoryName?: string
  excludeId?: string
  /** The current piece is sold: lead with that, and offer what can still be bought. */
  soldOut?: boolean
  /** The category's list loaded on the server for this product; skips the client request. */
  initialItems?: ApiProduct[]
}

const pickRelated = (items: ApiProduct[], excludeId?: string) =>
  items
    .filter((p) => p.id !== excludeId && !isApiSoldOut(p))
    .slice(0, 4)
    .map((p) => adaptProduct(p))

const Related: FC<RelatedProps> = ({
  categoryId,
  categorySlug,
  categoryName,
  excludeId,
  soldOut = false,
  initialItems,
}) => {
  const addItem = useCartStore((s) => s.addItem)
  const [fetched, setProducts] = useState<Product[]>([])
  const [fetching, setLoading] = useState(true)
  const seeded = useMemo(
    () => (initialItems ? pickRelated(initialItems, excludeId) : null),
    [initialItems, excludeId],
  )
  const products = seeded ?? fetched
  const loading = seeded ? false : fetching

  useEffect(() => {
    if (initialItems) return
    listProducts({ categoryId, limit: 16 })
      .then(({ items }) => {
        setProducts(pickRelated(items, excludeId))
      })
      .catch(() => {
        setProducts([])
      })
      .finally(() => {
        setLoading(false)
      })
  }, [categoryId, excludeId, initialItems])

  // On a sold-out page this row sits right under the buy box, so it holds its place while
  // loading instead of landing later and pushing the tabs below it down.
  if (loading && soldOut) {
    return (
      <section className="page-section" aria-hidden="true">
        <div className="h-9 w-64 max-w-full mb-6 rounded-full bg-surface opacity-60" />
        <div className="products-grid cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="min-h-[280px] rounded-[var(--radius-sm)] bg-surface opacity-60"
            />
          ))}
        </div>
      </section>
    )
  }
  if (loading || products.length === 0) return null

  return (
    <section className="page-section" aria-label={soldOut ? 'محصولات مشابه موجود' : undefined}>
      <SectionHeader
        title={
          soldOut ? (
            <>
              مدل‌های مشابه <em>موجود</em>
            </>
          ) : (
            <>
              محصولات <em>مشابه</em>
            </>
          )
        }
        aside={
          <ViewAllLink href={`/category/${categorySlug ?? 'new'}`}>
            {categorySlug && categoryName ? (
              <>
                {/* The long label pushed «محصولات مشابه» onto two lines on phones. */}
                <span className="sm:hidden" aria-hidden="true">
                  مشاهده‌ی همه
                </span>
                <span className="max-sm:sr-only">محصولات دسته‌ی {categoryName}</span>
              </>
            ) : (
              'همه‌ی محصولات'
            )}
          </ViewAllLink>
        }
      />
      <div className="products-grid cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} onAdd={addItem} />
        ))}
      </div>
    </section>
  )
}

export default memo(Related)
