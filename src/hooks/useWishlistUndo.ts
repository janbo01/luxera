import { useEffect, useRef, useState } from 'react'
import { useWishlistStore } from '../store/wishlistStore'
import { toFa } from '../utils/format'
import type { Product } from '../types'

type Removed = { kind: 'one'; product: Product; index: number } | { kind: 'all'; items: Product[] }

/**
 * Watches the wishlist for a single piece being taken out (the heart on a card) and offers
 * it back. `clearAll` empties the list and offers all of it back the same way.
 */
export function useWishlistUndo() {
  const [removed, setRemoved] = useState<Removed | null>(null)
  const restore = useWishlistStore((s) => s.restore)
  const clear = useWishlistStore((s) => s.clear)
  const clearing = useRef(false)

  useEffect(
    () =>
      useWishlistStore.subscribe((state, prev) => {
        if (clearing.current || state.items.length !== prev.items.length - 1) return
        const ids = new Set(state.items.map((x) => x.id))
        const index = prev.items.findIndex((x) => !ids.has(x.id))
        if (index !== -1) setRemoved({ kind: 'one', product: prev.items[index], index })
      }),
    [],
  )

  return {
    toast:
      removed &&
      (removed.kind === 'one'
        ? {
            id: `${removed.product.id}:${removed.index}`,
            message: `«${removed.product.fa}» از علاقه‌مندی‌ها حذف شد`,
          }
        : { id: 'all', message: `${toFa(removed.items.length)} قطعه از علاقه‌مندی‌ها حذف شد` }),
    undo: () => {
      if (removed?.kind === 'one') restore(removed.product, removed.index)
      if (removed?.kind === 'all') removed.items.forEach((p, i) => restore(p, i))
      setRemoved(null)
    },
    clearAll: () => {
      const items = useWishlistStore.getState().items
      if (!items.length) return
      clearing.current = true
      clear()
      clearing.current = false
      setRemoved({ kind: 'all', items })
    },
    dismiss: () => setRemoved(null),
  }
}
