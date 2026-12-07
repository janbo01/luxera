import { adaptProduct, type ApiProduct } from '../../api/product'
import { deadlineLine, occasionDeadline } from '../../data/occasions'
import { featureSplit, weeklyDrop, yaldaEdit } from '../../utils/rails'
import { isSoldOut, POOL_KEY, RAIL_SIZE } from '../../utils/stock'
import type { Product } from '../../types'
import type { HomeInitialData } from './homeInitial'

/** The Yalda band runs only while an order can still arrive in time. */
export const yaldaOn = (now: Date = new Date()) => {
  const d = occasionDeadline('yalda', now)
  return !!(d && deadlineLine(d))
}

/** Server pool rows → in-stock products, in the server's order. */
export function adaptPool(raw: Partial<ApiProduct>[] | undefined): Product[] {
  return (raw ?? []).map((p) => adaptProduct(p as ApiProduct)).filter((p) => !isSoldOut(p))
}

/**
 * What the rails above the category tabs take from the pool: the seasonal edit (when it runs),
 * the large editorial piece and the weekly drop. `shownAbove` is what the category rail skips.
 */
export function homePicks(pool: Product[], seasonal: boolean, now: Date = new Date()) {
  const taken = new Set(seasonal ? yaldaEdit(pool).map((p) => p.id) : [])
  const { lead, rest } = featureSplit(pool, taken, now)
  const shownAbove = new Set([...taken, ...rest.map((p) => p.id), ...(lead ? [lead.id] : [])])
  return { taken, lead, rest, shownAbove }
}

/**
 * Pool rows any rail can still pick, whatever the seasonal flag and clock say when the island
 * hydrates: the seasonal edit, plus — with and without it removed — the weekly drop and the
 * newest RAIL_SIZE (the undated fallback). Each picker keeps the pool's order, so running it on
 * this subsequence gives the same picks as on the whole pool.
 */
function poolKeep(pool: Product[], now: Date): Set<string> {
  const yalda = yaldaEdit(pool)
  const keep = new Set(yalda.map((p) => p.id))
  const withoutYalda = pool.filter((p) => !keep.has(p.id))
  for (const list of [pool, withoutYalda]) {
    for (const p of list.slice(0, RAIL_SIZE)) keep.add(p.id)
    for (const p of weeklyDrop(list, now).items) keep.add(p.id)
  }
  return keep
}

/**
 * Splits the SSR lists between the home islands and trims each to what it can render: the
 * pool to the pieces its rails can pick, each category row to its first RAIL_SIZE in-stock
 * pieces not already shown above. The full lists used to ride along as props (~180 products)
 * for about 30 visible cards.
 */
export function splitHomeLists(data: HomeInitialData | null | undefined, now: Date = new Date()) {
  const rawPool = data?.carousels?.[POOL_KEY] ?? []
  const pool = adaptPool(rawPool)
  const keep = poolKeep(pool, now)
  const { shownAbove } = homePicks(pool, yaldaOn(now), now)

  const upper: HomeInitialData | null = rawPool.length
    ? { carousels: { [POOL_KEY]: rawPool.filter((p) => !!p.id && keep.has(p.id)) } }
    : null

  const rows: Record<string, Partial<ApiProduct>[]> = {}
  for (const [key, list] of Object.entries(data?.carousels ?? {})) {
    if (key === POOL_KEY) continue
    const trimmed = list
      .filter((p) => !(p.id && shownAbove.has(p.id)) && p.stock_count !== 0)
      .slice(0, RAIL_SIZE)
    // Nothing left: leave the key out, so the rail fetches on the client as before.
    if (trimmed.length) rows[key] = trimmed
  }
  const lower: HomeInitialData | null =
    data?.categories?.length || Object.keys(rows).length
      ? {
          categories: data?.categories,
          carousels: Object.keys(rows).length ? rows : undefined,
        }
      : null

  return { upper, lower, exclude: [...shownAbove] }
}
