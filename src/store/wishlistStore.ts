import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { STORAGE_KEYS } from '../utils/constants'
import type { Product } from '../types'
import * as userApi from '../api/user'
import { adaptChoiceFields, batchProducts, type ApiBatchItem } from '../api/product'

function isLoggedIn(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.auth)
    if (!raw) return false
    return JSON.parse(raw)?.state?.isLoggedIn === true
  } catch {
    return false
  }
}

export function batchItemToProduct(b: ApiBatchItem): Product {
  return {
    id: b.id,
    slug: b.slug ?? undefined,
    fa: b.title,
    en: b.title,
    cat: '',
    catId: '',
    price: parseFloat(b.price),
    oldPrice: b.old_price ? parseFloat(b.old_price) : null,
    badge: null,
    illus: 'NecklaceB',
    illusAlt: 'NecklaceC',
    meta: [],
    imageUrl: b.image_url || undefined,
    stockCount: b.stock_count,
    ...adaptChoiceFields(b),
  }
}

/** Today's values for a saved piece, from the batch endpoint. */
export type LiveFields = { price: number; stockCount?: number } & Pick<
  Product,
  'hasSizes' | 'variantCount' | 'soleVariantId'
>

interface WishlistState {
  items: Product[]
  toggle: (product: Product) => void
  remove: (id: string) => void
  /** Puts a just-removed piece back where it was, saved price included (undo). */
  restore: (product: Product, index: number) => void
  has: (id: string) => boolean
  clear: () => void
  /** Updates current price, stock and quick-add fields (keeps the saved price), so drops,
   *  sell-outs and variant changes since saving show. */
  refreshLive: (live: Record<string, LiveFields>) => void
  syncFromServer: () => Promise<void>
  /** On sign-in: saves the pieces picked as a guest to the account, then loads the account's list. */
  mergeOnSignIn: () => Promise<void>
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],

      toggle: (product) => {
        const exists = get().items.some((x) => x.id === product.id)
        set((state) => ({
          items: exists
            ? state.items.filter((x) => x.id !== product.id)
            : [...state.items, { ...product, savedPrice: product.price }],
        }))
        if (isLoggedIn()) {
          if (exists) {
            userApi.removeWishlistItem(product.id).catch(() => {})
          } else {
            userApi.addWishlistItem(product.id).catch(() => {})
          }
        }
      },

      remove: (id) => {
        set((state) => ({ items: state.items.filter((x) => x.id !== id) }))
        if (isLoggedIn()) {
          userApi.removeWishlistItem(id).catch(() => {})
        }
      },

      restore: (product, index) => {
        if (get().items.some((x) => x.id === product.id)) return
        set((state) => {
          const items = [...state.items]
          items.splice(Math.min(index, items.length), 0, product)
          return { items }
        })
        if (isLoggedIn()) {
          userApi.addWishlistItem(product.id).catch(() => {})
        }
      },

      has: (id) => get().items.some((x) => x.id === id),

      clear: () => {
        const ids = get().items.map((x) => x.id)
        set({ items: [] })
        // Without this the account's copy brought every piece back at the next sign-in.
        if (isLoggedIn()) ids.forEach((id) => userApi.removeWishlistItem(id).catch(() => {}))
      },

      refreshLive: (live) =>
        set((state) => ({
          items: state.items.map((x) =>
            live[x.id]
              ? {
                  ...x,
                  price: live[x.id].price,
                  stockCount: live[x.id].stockCount ?? x.stockCount,
                  // Replaced, not merged: a variant saved weeks ago may be sold or deleted,
                  // and quick add must not put it in the cart.
                  hasSizes: live[x.id].hasSizes,
                  variantCount: live[x.id].variantCount,
                  soleVariantId: live[x.id].soleVariantId,
                  savedPrice: x.savedPrice ?? x.price,
                }
              : x,
          ),
        })),

      syncFromServer: async () => {
        try {
          const serverItems = await userApi.getWishlist()
          if (!serverItems.length) {
            set({ items: [] })
            return
          }
          const ids = serverItems.map((i) => i.product_id)
          const batch = await batchProducts(ids)
          const saved = new Map(get().items.map((x) => [x.id, x.savedPrice]))
          const products = batch.map((b) => ({
            ...batchItemToProduct(b),
            savedPrice: saved.get(b.id),
          }))
          set({ items: products })
        } catch {
          // Network errors don't clear local wishlist
        }
      },

      mergeOnSignIn: async () => {
        const guest = get().items
        if (guest.length) {
          let onServer: Set<string>
          try {
            onServer = new Set((await userApi.getWishlist()).map((i) => i.product_id))
          } catch {
            return
          }
          const results = await Promise.allSettled(
            guest.filter((x) => !onServer.has(x.id)).map((x) => userApi.addWishlistItem(x.id)),
          )
          // A piece that didn't reach the account would vanish in the sync below: keep the
          // local list instead.
          if (results.some((r) => r.status === 'rejected')) return
        }
        await get().syncFromServer()
      },
    }),
    { name: STORAGE_KEYS.wishlist },
  ),
)

export const selectWishlistCount = (state: WishlistState) => state.items.length
