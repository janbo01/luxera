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
  excludeId?: string
  /** The current piece is sold: lead with that, and offer what can still be bought. */
  soldOut?: boolean
}

const Related: FC<RelatedProps> = ({ categoryId, excludeId, soldOut = false }) => {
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

  if (loading || products.length === 0) return null

  return (
    <section className="page-section" aria-label={soldOut ? 'مشابه‌های این قطعه' : undefined}>
      <SectionHeader
        size="sm"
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
        aside={<ViewAllLink href="/category/new">همه‌ی محصولات</ViewAllLink>}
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
