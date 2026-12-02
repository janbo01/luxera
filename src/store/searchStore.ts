import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CATEGORIES } from '../data/categories'
import {
  STORAGE_KEYS,
  SEARCH_MAX_PRODUCTS,
  SEARCH_MAX_CATEGORIES,
  SEARCH_MIN_QUERY_LENGTH,
  SEARCH_MAX_RECENT,
} from '../utils/constants'
import type { Product, Category } from '../types'
import { listProducts, adaptProduct } from '../api/product'
import { normalizeQuery } from '../utils/format'
import { soldOutLast } from '../utils/stock'
import { useCartStore } from './cartStore'

export interface SearchResult {
  products: Product[]
  categories: Category[]
}

interface SearchState {
  isOpen: boolean
  query: string
  results: SearchResult
  /** A product lookup for the current query is still in flight. */
  searching: boolean
  /** The last product lookup failed (as opposed to finding nothing). */
  failed: boolean
  recentSearches: string[]

  open: () => void
  close: () => void
  setQuery: (q: string) => void
  commit: (q: string) => void
  removeRecent: (q: string) => void
  clearRecent: () => void
}

export const useSearchStore = create<SearchState>()(
  persist(
    (set, get) => {
      let searchTimer: ReturnType<typeof setTimeout> | null = null
      return {
        isOpen: false,
        query: '',
        results: { products: [], categories: [] },
        searching: false,
        failed: false,
        recentSearches: [],

        // Drawers share one layer, so search replaces the cart rather than opening under it.
        open: () => {
          useCartStore.getState().closeCart()
          set({ isOpen: true })
        },
        close: () => {
          if (searchTimer) clearTimeout(searchTimer)
          set({
            isOpen: false,
            query: '',
            searching: false,
            failed: false,
            results: { products: [], categories: [] },
          })
        },

        setQuery: (q) => {
          set({ query: q })
          const trimmed = q.trim()
          if (trimmed.length < SEARCH_MIN_QUERY_LENGTH) {
            if (searchTimer) clearTimeout(searchTimer)
            set({ searching: false, failed: false, results: { products: [], categories: [] } })
            return
          }

          const categories = CATEGORIES.filter(
            (c) =>
              !['bridal', 'mens'].includes(c.id) &&
              (c.fa.includes(normalizeQuery(trimmed)) ||
                c.en.toLowerCase().includes(trimmed.toLowerCase())),
          ).slice(0, SEARCH_MAX_CATEGORIES)

          set({
            searching: true,
            failed: false,
            results: { products: get().results.products, categories },
          })

          if (searchTimer) clearTimeout(searchTimer)
          searchTimer = setTimeout(async () => {
            // A slower earlier request must not overwrite results for what's typed now.
            const isCurrent = () => get().isOpen && get().query.trim() === trimmed
            try {
              // Over-fetch so sold-out pieces can drop below in-stock ones before trimming.
              const { items } = await listProducts({
                q: normalizeQuery(trimmed),
                limit: SEARCH_MAX_PRODUCTS * 3,
              })
              if (!isCurrent()) return
              set((state) => ({
                searching: false,
                results: {
                  ...state.results,
                  products: soldOutLast(items.map((p) => adaptProduct(p))).slice(
                    0,
                    SEARCH_MAX_PRODUCTS,
                  ),
                },
              }))
            } catch {
              // Keep current results on error, but don't let "nothing found" stand for it.
              if (isCurrent()) set({ searching: false, failed: true })
            }
          }, 300)
        },

        commit: (q) => {
          const trimmed = q.trim()
          if (!trimmed) return
          const prev = get().recentSearches.filter((r) => r.toLowerCase() !== trimmed.toLowerCase())
          set({ recentSearches: [trimmed, ...prev].slice(0, SEARCH_MAX_RECENT) })
        },

        removeRecent: (q) =>
          set((state) => ({
            recentSearches: state.recentSearches.filter((r) => r !== q),
          })),

        clearRecent: () => set({ recentSearches: [] }),
      }
    },
    {
      name: STORAGE_KEYS.search,
      partialize: (state) => ({ recentSearches: state.recentSearches }),
    },
  ),
)
