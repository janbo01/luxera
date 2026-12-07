import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { STORAGE_KEYS } from '../utils/constants'
import { hasPrice } from '../utils/stock'
import { quickAddVariant } from '../utils/productChoice'
import type { CartItem, CartVariant, Product } from '../types'

export const cartLineKey = (productId: string, variant?: CartVariant): string =>
  variant ? `${productId}:${variant.id}` : productId

export interface CartGift {
  wrap: boolean
  message: string
}

/** What the last live check changed on a line, so the cart and summary can say so. */
export interface CartLineNote {
  /** The price the line had before the live check (it now carries the current one). */
  prevPrice?: number
  /** Nothing left in stock: the line stays, flagged, until the shopper removes it. */
  soldOut?: boolean
  /** The quantity was lowered to what is left in stock. */
  clampedTo?: number
}

export type CartLive = Record<string, { price: number; stockCount?: number }>

interface CartState {
  items: CartItem[]
  /** Per line key; from the last refreshLive. Not persisted. */
  lineNotes: Record<string, CartLineNote>
  /** Re-prices lines and clamps quantities to current stock (keyed by product id). */
  refreshLive: (live: CartLive) => void
  isOpen: boolean
  /** Gift wrap and card text: set in the drawer or by the gift finder, read by checkout. */
  gift: CartGift
  setGift: (gift: Partial<CartGift>) => void
  /** Most recent add attempt — drives the confirmation toast. `full`: nothing was added
   *  because the cart already holds all the stock. Not persisted. */
  lastAdded: { name: string; at: number; full?: boolean } | null
  addItem: (product: Product, variant?: CartVariant) => void
  increment: (key: string) => void
  decrement: (key: string) => void
  remove: (key: string) => void
  /** Drops several lines at once (e.g. the ones a paid order covered). */
  removeLines: (keys: string[]) => void
  /** Puts a removed line back where it was (undo). */
  restore: (item: CartItem, index: number) => void
  clearCart: () => void
  openCart: () => void
  closeCart: () => void
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      lineNotes: {},
      isOpen: false,
      lastAdded: null,
      gift: { wrap: false, message: '' },

      refreshLive: (live) =>
        set((state) => {
          const lineNotes: Record<string, CartLineNote> = {}
          const items = state.items.map((x) => {
            const row = live[x.id]
            if (!row) return x
            const note: CartLineNote = {}
            let next = x
            if (Number.isFinite(row.price) && row.price > 0 && row.price !== x.price) {
              note.prevPrice = x.price
              next = { ...next, price: row.price }
            }
            if (row.stockCount !== undefined) {
              // The batch count is the product's total; a variant line keeps its own (lower)
              // cap from when it was added, so the total only ever tightens it.
              const stock = x.variant
                ? Math.min(x.stockCount ?? Infinity, row.stockCount)
                : row.stockCount
              if (stock < 1) note.soldOut = true
              else if (x.qty > stock) {
                note.clampedTo = stock
                next = { ...next, qty: stock }
              }
              if (stock !== x.stockCount) next = { ...next, stockCount: stock }
            }
            if (Object.keys(note).length) lineNotes[x.key] = note
            return next
          })
          return { items, lineNotes }
        }),

      setGift: (gift) => set((state) => ({ gift: { ...state.gift, ...gift } })),

      addItem: (product, chosen) =>
        set((state) => {
          if (!hasPrice(product)) return state
          // A quick add (card, wishlist, gift finder) passes no variant: use the sole in-stock
          // one when the API names it, so the line matches an add from the product page.
          const variant = chosen ?? quickAddVariant(product)
          const key = cartLineKey(product.id, variant)
          const existing = state.items.find((x) => x.key === key)
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate(existing ? [8] : [15])
          }
          const lastAdded = { name: product.fa, at: Date.now() }
          if (existing) {
            const maxQty = existing.stockCount ?? Infinity
            if (existing.qty >= maxQty) return { lastAdded: { ...lastAdded, full: true } }
            return {
              items: state.items.map((x) => (x.key === key ? { ...x, qty: x.qty + 1 } : x)),
              lastAdded,
            }
          }
          if ((product.stockCount ?? 1) < 1) return state
          return { items: [...state.items, { ...product, key, variant, qty: 1 }], lastAdded }
        }),

      increment: (key) =>
        set((state) => ({
          items: state.items.map((x) => {
            if (x.key !== key) return x
            const maxQty = x.stockCount ?? Infinity
            if (x.qty >= maxQty) return x
            return { ...x, qty: x.qty + 1 }
          }),
        })),

      decrement: (key) =>
        set((state) => ({
          items: state.items.map((x) =>
            x.key === key ? { ...x, qty: Math.max(1, x.qty - 1) } : x,
          ),
        })),

      remove: (key) =>
        set((state) => {
          const lineNotes = { ...state.lineNotes }
          delete lineNotes[key]
          return { items: state.items.filter((x) => x.key !== key), lineNotes }
        }),

      removeLines: (keys) =>
        set((state) => {
          const items = state.items.filter((x) => !keys.includes(x.key))
          return items.length ? { items } : { items, gift: { wrap: false, message: '' } }
        }),

      restore: (item, index) =>
        set((state) => {
          if (state.items.some((x) => x.key === item.key)) return state
          const items = [...state.items]
          items.splice(Math.min(index, items.length), 0, item)
          return { items }
        }),

      clearCart: () => set({ items: [], lineNotes: {}, gift: { wrap: false, message: '' } }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
    }),
    {
      name: STORAGE_KEYS.cart,
      version: 1,
      partialize: (state) => ({ items: state.items, gift: state.gift }),
      // v0 lines were keyed by product id alone.
      migrate: (persisted) => {
        const state = persisted as { items?: Array<Omit<CartItem, 'key'> & { key?: string }> }
        return {
          items: (state.items ?? []).map((it) => ({ ...it, key: it.key ?? it.id })),
        } as Pick<CartState, 'items'>
      },
      // Older stored carts have no gift field.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Pick<CartState, 'items' | 'gift'>>
        return { ...current, ...p, gift: { ...current.gift, ...p.gift } }
      },
    },
  ),
)

export const selectTotalQty = (state: CartState) => state.items.reduce((s, it) => s + it.qty, 0)
