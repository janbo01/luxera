import { formatToman } from '../utils/format'
import { RETURN_DAYS } from '../data/claims'

interface ProductSeoSource {
  seo_title?: string | null
  seo_description?: string | null
  title_fa?: string | null
  title?: string | null
  short_description?: string | null
  price?: number | string | null
  stock_count?: number
  variants?: { quantity: number }[] | null
}

// Admin-generated SEO titles end in a brand suffix; the page appends the brand itself.
const BRAND_SUFFIX = /\s*[|·\-–]\s*(خرید آنلاین از )?لوکسرا\s*$/

function priceOf(p: ProductSeoSource): number {
  const n = Number(p.price)
  return Number.isFinite(n) && n > 0 ? n : 0
}

/** Same rule as adaptProduct + isSoldOut: list rows carry stock_count, detail rows variants. */
function isSoldOutSource(p: ProductSeoSource): boolean {
  const stock = p.stock_count ?? p.variants?.reduce((n, v) => n + v.quantity, 0)
  return stock === 0
}

/** Title without the site suffix (the layout / usePageMeta append "| Luxera · لوکسرا"). */
export function productSeoTitle(p: ProductSeoSource): string {
  const name = (p.seo_title || p.title_fa || p.title || 'محصول').replace(BRAND_SUFFIX, '').trim()
  if (isSoldOutSource(p)) return `${name.replace(/^خرید\s+/, '')} | ناموجود`
  const withVerb = name.startsWith('خرید') ? name : `خرید ${name}`
  const price = priceOf(p)
  return price ? `${withVerb} | قیمت ${formatToman(price)}` : withVerb
}

const DESCRIPTION_MAX = 160

/** Cut at the last word that fits, so Google shows the whole snippet rather than its own «…». */
function clip(s: string): string {
  if (s.length <= DESCRIPTION_MAX) return s
  const cut = s.slice(0, DESCRIPTION_MAX - 1)
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[،؛,.\s]+$/, '')}…`
}

export function productSeoDescription(p: ProductSeoSource): string | undefined {
  const base = (p.seo_description || p.short_description || '').trim()
  if (!base) return undefined
  if (isSoldOutSource(p)) return clip(`فعلاً ناموجود؛ مشابه‌هایش را در لوکسرا ببینید. ${base}`)
  const price = priceOf(p)
  // Lead with price: Google cuts snippets at ~155 characters.
  return clip(
    price && !base.includes('قیمت')
      ? `قیمت ${formatToman(price)}، بازگشت رایگان تا ${RETURN_DAYS}. ${base}`
      : base,
  )
}

/** Schema.org only accepts ISO 4217 codes, so toman prices are published as IRR (×10). */
export function tomanToRial(toman: number | string | null | undefined): string {
  const n = Number(toman)
  return Number.isFinite(n) ? String(Math.round(n * 10)) : ''
}
