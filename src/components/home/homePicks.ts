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
function forHome(p: Partial<ApiProduct>, keepDate: boolean): Partial<ApiProduct> {
  const { title_fa, title_en, category_id, created_at, rating, review_count, ...rest } = p
  void title_en
  void category_id
  const out: Partial<ApiProduct> = rest
  if (title_fa && title_fa !== p.title) out.title_fa = title_fa
  if (review_count) out.review_count = review_count
  if (rating && review_count) out.rating = rating
  if (keepDate && created_at) out.created_at = created_at
  return out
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
 * pool to the pieces its rails can pick, each category row to its first in-stock pieces not
 * already shown above (plus spares; see below). The full lists used to ride along as props (~180 products)
 * for about 30 visible cards.
 */
export function splitHomeLists(data: HomeInitialData | null | undefined, now: Date = new Date()) {
  const rawPool = data?.carousels?.[POOL_KEY] ?? []
  const pool = adaptPool(rawPool)
  const keep = poolKeep(pool, now)
  // The islands decide whether the Yalda edit runs with the visitor's clock, which can differ
  // from the server's near the cutoff (or on a cached page). Trim the category rows only by
  // what the rails above show either way, and keep a few spares, so the lower island can skip
  // whatever is actually shown above (homePicks again, in the browser) and still fill a rail.
  // Only around the switch (a day either side, for clock skew and cached pages) can the
  // browser disagree with this render; otherwise both lists are the same and there are no spares.
  const DAY = 24 * 60 * 60 * 1000
  const states = [-DAY, 0, DAY].map((d) => yaldaOn(new Date(now.getTime() + d)))
  const near = states.some((on) => on !== states[1])
  const shownOn = homePicks(pool, near ? true : states[1], now).shownAbove
  const shownOff = near ? homePicks(pool, false, now).shownAbove : shownOn
  const shownBoth = new Set([...shownOn].filter((id) => shownOff.has(id)))
  const spares = new Set([...shownOn, ...shownOff]).size - shownBoth.size

  const upper: HomeInitialData | null = rawPool.length
    ? {
        carousels: {
          [POOL_KEY]: rawPool.filter((p) => !!p.id && keep.has(p.id)).map((p) => forHome(p, true)),
        },
      }
    : null

  const rows: Record<string, Partial<ApiProduct>[]> = {}
  for (const [key, list] of Object.entries(data?.carousels ?? {})) {
    if (key === POOL_KEY) continue
    const trimmed = list
      .filter((p) => !(p.id && shownBoth.has(p.id)) && p.stock_count !== 0)
      .slice(0, RAIL_SIZE + spares)
      .map((p) => forHome(p, false))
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

  // What the rails above show with and without the Yalda edit; HomeLower picks one by its clock.
  return { upper, lower, exclude: { seasonal: [...shownOn], plain: [...shownOff] } }
}
