import { useEffect, useState } from 'react'
import { useWishlistStore } from '../store/wishlistStore'
import type { Product } from '../types'

interface Removed {
  product: Product
  index: number
}

/**
 * Watches the wishlist for a single piece being taken out (the heart on a card) and offers
 * it back. Clearing the whole list has its own confirmation, so it isn't offered here.
 */
export function useWishlistUndo() {
  const [removed, setRemoved] = useState<Removed | null>(null)
  const restore = useWishlistStore((s) => s.restore)

  useEffect(
    () =>
      useWishlistStore.subscribe((state, prev) => {
        if (state.items.length !== prev.items.length - 1) return
        const ids = new Set(state.items.map((x) => x.id))
        const index = prev.items.findIndex((x) => !ids.has(x.id))
        if (index !== -1) setRemoved({ product: prev.items[index], index })
      }),
    [],
  )

  return {
    toast: removed && {
      id: `${removed.product.id}:${removed.index}`,
      message: `«${removed.product.fa}» از علاقه‌مندی‌ها حذف شد`,
    },
    undo: () => {
      if (removed) restore(removed.product, removed.index)
      setRemoved(null)
    },
    dismiss: () => setRemoved(null),
  }
}
