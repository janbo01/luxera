import type { FC } from 'react'

/** Placeholder cards shaped like ProductCard, so the grid doesn't jump when products arrive. */
export const skeletonCards = (n: number) =>
  Array.from({ length: n }, (_, i) => (
    <div key={`sk-${i}`} className="animate-pulse" aria-hidden="true">
      <div className="aspect-square bg-plate rounded-[var(--radius)]" />
      <div className="h-4 bg-plate rounded-xs w-4/5 mt-3.5" />
      <div className="h-4 bg-plate rounded-xs w-2/5 mt-2.5" />
    </div>
  ))

const ProductGridSkeleton: FC<{ count?: number }> = ({ count = 6 }) => (
  <div
    className="products-grid"
    aria-busy="true"
    role="status"
    aria-label="در حال بارگذاری محصولات"
  >
    {skeletonCards(count)}
  </div>
)

export default ProductGridSkeleton
