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
 * A row trimmed to what the home islands read, since every field rides along in the page's
 * HTML as island props. adaptProduct falls back for what is left out: title_fa → title,
 * title_en → title, a zero rating/review count → none. Nothing on the home page reads
 * category_id (catId) or title_en (en), and only the pool's weekly drop reads created_at.
 */
function forHome(p: Partial<ApiProduct>): Partial<ApiProduct> {
  const { title_fa, title_en, category_id, created_at, rating, review_count, ...rest } = p
  void title_en
  void category_id
  const out: Partial<ApiProduct> = rest
  if (title_fa && title_fa !== p.title) out.title_fa = title_fa
  if (review_count) out.review_count = review_count
  if (rating && review_count) out.rating = rating
  if (created_at) out.created_at = created_at
  return out
}

/**
 * What the rails above the category tabs take from the pool: the seasonal edit (when it runs),
 * the large editorial piece and the weekly drop.
 */
export function homePicks(pool: Product[], seasonal: boolean, now: Date = new Date()) {
  const taken = new Set(seasonal ? yaldaEdit(pool).map((p) => p.id) : [])
  const { lead, rest } = featureSplit(pool, taken, now)
  return { taken, lead, rest }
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
 * Splits the SSR lists between the home islands and trims each to what it renders: the pool to
 * the pieces its rails can pick (the full lists used to ride along as props, ~180 products for
 * about 30 visible cards), and the category tiles to the category list alone.
 */
export function splitHomeLists(data: HomeInitialData | null | undefined, now: Date = new Date()) {
  const rawPool = data?.carousels?.[POOL_KEY] ?? []
  const pool = adaptPool(rawPool)
  const keep = poolKeep(pool, now)

  const upper: HomeInitialData | null = rawPool.length
    ? {
        carousels: {
          [POOL_KEY]: rawPool.filter((p) => !!p.id && keep.has(p.id)).map((p) => forHome(p)),
        },
      }
    : null

  const categories: HomeInitialData | null = data?.categories?.length
    ? { categories: data.categories }
    : null

  return { upper, categories }
}
