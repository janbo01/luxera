import { isRedTone } from './colorSwatch'
import { RAIL_SIZE } from './stock'
import type { Product } from '../types'

export const LAST_UNIT_LABEL = '۱ عدد مانده'

/** Pieces with exactly one unit left, tagged with the calm gold «۱ عدد مانده» badge. */
export function oneOffs(list: Product[]): Product[] {
  return list
    .filter((p) => p.stockCount === 1)
    .slice(0, RAIL_SIZE)
    .map((p) => (p.oldPrice ? p : { ...p, badge: LAST_UNIT_LABEL, badgeKind: 'limited' as const }))
}

const GIFT_PRICE_CAP = 1_000_000

/** Yalda edit: reds and garnets first, then gift-priced pieces, newest first within each. */
export function yaldaEdit(list: Product[]): Product[] {
  const red = (p: Product) => !!p.colors?.some((c) => isRedTone(c.name, c.hex))
  const reds = list.filter(red)
  const rest = list.filter((p) => !red(p) && p.price <= GIFT_PRICE_CAP)
  return [...reds, ...rest].slice(0, RAIL_SIZE)
}

const DAY_MS = 86_400_000
const DROP_MIN = 4
const DROP_MAX_AGE_DAYS = 14

/** Saturday that starts the Tehran week containing `d`, as YYYY-MM-DD. */
function weekStart(d: Date): string {
  const tehran = new Date(d.getTime() + 3.5 * 60 * 60 * 1000)
  const daysSinceSat = (tehran.getUTCDay() + 1) % 7
  return new Date(tehran.getTime() - daysSinceSat * DAY_MS).toISOString().slice(0, 10)
}

/** Kicker and title for the drop rail, from the products it ended up showing. */
export function dropHeading(products: Product[], now: Date = new Date()) {
  const { week } = weeklyDrop(products, now)
  if (!week) return { kicker: 'تازه‌های لوکسرا', title: 'جدیدترین محصولات' }
  const thisWeek = weekStart(now) === weekStart(week)
  const day = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    day: 'numeric',
    month: 'long',
    timeZone: 'Asia/Tehran',
  }).format(week)
  return {
    kicker: `دراپ هفته‌ی ${day}`,
    title: thisWeek ? 'تازه‌های این هفته' : 'تازه‌های هفته‌ی پیش',
  }
}

export interface WeeklyDrop {
  items: Product[]
  /** Saturday the drop's week began; null when there's no recent dated drop. */
  week: Date | null
}

/**
 * The latest week that listed at least DROP_MIN pieces, if it began within the last two
 * weeks. Otherwise the newest pieces, undated, so the rail never claims a drop that isn't there.
 */
export function weeklyDrop(list: Product[], now: Date = new Date()): WeeklyDrop {
  const dated = list.filter((p) => p.createdAt && !Number.isNaN(Date.parse(p.createdAt)))
  const latest = dated[0]
  if (latest) {
    const week = weekStart(new Date(latest.createdAt!))
    const items = dated.filter((p) => weekStart(new Date(p.createdAt!)) === week)
    const weekDate = new Date(`${week}T00:00:00+03:30`)
    if (
      items.length >= DROP_MIN &&
      now.getTime() - weekDate.getTime() <= DROP_MAX_AGE_DAYS * DAY_MS
    ) {
      return { items: items.slice(0, RAIL_SIZE), week: weekDate }
    }
  }
  return { items: list.slice(0, RAIL_SIZE), week: null }
}
