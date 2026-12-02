import { useState, useEffect, memo, type FC } from 'react'

import SectionHeader from '../shared/SectionHeader'
import ViewAllLink from '../shared/ViewAllLink'
import { useCartStore } from '../../store/cartStore'
import { listProducts, adaptProduct } from '../../api/product'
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
}

const Related: FC<RelatedProps> = ({
  categoryId,
  categorySlug,
  categoryName,
  excludeId,
  soldOut = false,
}) => {
  const addItem = useCartStore((s) => s.addItem)
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listProducts({ categoryId, limit: 16 })
      .then(({ items }) => {
        const buyable = items.filter((p) => p.id !== excludeId && !isApiSoldOut(p))
        setProducts(buyable.slice(0, 4).map((p) => adaptProduct(p)))
      })
      .catch(() => {
        setProducts([])
      })
      .finally(() => {
        setLoading(false)
      })
  }, [categoryId, excludeId])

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
    <section className="page-section" aria-label={soldOut ? 'مشابه‌های این قطعه' : undefined}>
      <SectionHeader
        title={
          soldOut ? (
            <>
              این قطعه فروخته شد؛ <em>مشابه‌هایش</em>
            </>
          ) : (
            <>
              محصولات <em>مشابه</em>
            </>
          )
        }
        aside={
          <ViewAllLink href={`/category/${categorySlug ?? 'new'}`}>
            {categorySlug && categoryName ? `همه‌ی ${categoryName}‌ها` : 'همه‌ی محصولات'}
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
