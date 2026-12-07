/**
 * Server-side utilities shared across Astro pages.
 * Handles theme CSS fetching and data pre-fetching from APIs.
 */
import { createHash } from 'node:crypto'
import { deriveThemeCSS } from '../utils/themeTokens'
import { CATEGORIES } from '../data/categories'
import { lookSlugs } from '../data/lookPairs'
import { CLAIMS } from '../data/claims'
import { imgSet, HERO_LCP } from '../utils/cdnImage'
import { hasPrice, isApiSoldOut, POOL_FETCH, POOL_KEY, RAIL_FETCH } from '../utils/stock'
import type { ApiBanner } from '../api/store'
import type { HomeInitialData } from '../components/home/homeInitial'
import type { CspHash } from 'astro'

const SITE_URL = 'https://luxera.ir'

// Use process.env so the Docker-internal hostnames (http://store:8084) are
// read at request time from the container's runtime environment, not baked
// into the bundle. Falls back to the public URL if unset (e.g. local dev).
const storeApiBase =
  (typeof process !== 'undefined' && process.env.STORE_API) ||
  import.meta.env.PUBLIC_STORE_API ||
  ''
const productApiBase =
  (typeof process !== 'undefined' && process.env.PRODUCT_API) ||
  import.meta.env.PUBLIC_PRODUCT_API ||
  ''

// ── Helpers ──────────────────────────────────────────────────────────────────

function unwrap(json: unknown): unknown {
  if (json && typeof json === 'object') {
    const o = json as Record<string, unknown>
    if ('success' in o && 'data' in o) return o.data
  }
  return json
}

export function safeJson(val: unknown): string {
  return JSON.stringify(val).replace(/<\/script>/gi, '<\\/script>')
}

// ── CSP hashing ────────────────────────────────────────────────────────────────
// Hashes inline <script>/<style> content the same way Astro does (sha256 of the
// element's exact text, base64, `sha256-` prefix), for content Astro's own build-time
// CSP hashing (astro.config.mjs `security.csp`) can't see: the theme <style> tag (its
// content is per-request, from store settings) and <HydrateReader />'s script (marked
// is:inline so it stays a classic, always-re-executing script — see HydrateReader.astro).

export function cspHash(content: string): CspHash {
  return `sha256-${createHash('sha256').update(content, 'utf8').digest('base64')}`
}

/**
 * A `<script type="application/json" data-hydrate="varName">` block holding `data`, read
 * by <HydrateReader /> into `window.<varName>`. Inert to the browser (not a JS mimetype),
 * so — unlike an executable <script> — it needs no CSP hash and survives Astro
 * ClientRouter's client-side page swaps, where the browser still enforces the
 * *originating* page's CSP against newly inserted content.
 */
export function jsonIsland(varName: string, data: unknown): string {
  return `<script type="application/json" data-hydrate="${varName}">${safeJson(data)}</script>`
}

// ── Theme & Settings ──────────────────────────────────────────────────────────

export interface SocialSettings {
  instagram_url: string
  whatsapp_number: string
  bale_link: string
  ita_link: string
  support_phone: string
  support_landline: string
  support_email: string
}

interface RawSettings {
  theme_bg?: string
  theme_brand?: string
  theme_accent?: string
  theme_light?: string
  theme_text?: string
  instagram_url?: string
  whatsapp_number?: string
  bale_link?: string
  ita_link?: string
  support_phone?: string
  support_landline?: string
  support_email?: string
  [key: string]: string | undefined
}

let _rawSettingsCache: RawSettings | null = null
let _themeCache: { html: string; hash: CspHash | '' } | null = null
let _themeExpiry = 0
let _settingsRefreshInflight: Promise<void> | null = null

async function fetchRawSettings(): Promise<RawSettings> {
  const now = Date.now()
  if (_rawSettingsCache && now < _themeExpiry) return _rawSettingsCache

  if (!storeApiBase) return _rawSettingsCache ?? {}

  // Stale-while-revalidate: serve cached data immediately and refresh in the background
  if (_rawSettingsCache) {
    _themeExpiry = now + 5 * 60 * 1000
    if (!_settingsRefreshInflight) {
      _settingsRefreshInflight = fetch(`${storeApiBase}/store/settings`, {
        signal: AbortSignal.timeout(5000),
      })
        .then(async (r) => {
          if (!r.ok) return
          const raw = unwrap(await r.json()) as RawSettings
          _rawSettingsCache = raw
          _themeCache = null
          _themeExpiry = Date.now() + 5 * 60 * 1000
        })
        .catch(() => {})
        .finally(() => {
          _settingsRefreshInflight = null
        })
    }
    return _rawSettingsCache
  }

  try {
    const r = await fetch(`${storeApiBase}/store/settings`, {
      signal: AbortSignal.timeout(5000),
    })
    if (!r.ok) return {}
    const raw = unwrap(await r.json()) as RawSettings
    _rawSettingsCache = raw
    _themeExpiry = Date.now() + 5 * 60 * 1000
    return raw
  } catch {
    return {}
  }
}

export async function fetchThemeStyleTag(): Promise<{ html: string; hash: CspHash | '' }> {
  if (_themeCache && Date.now() < _themeExpiry) return _themeCache
  const raw = await fetchRawSettings()
  if (!raw || Object.keys(raw).length === 0) return { html: '', hash: '' }
  const bg = raw.theme_bg || '#FDF8F0'
  const brand = raw.theme_brand || '#C4873A'
  const accent = raw.theme_accent || '#3D2B20'
  const light = raw.theme_light || '#F5EDE0'
  const text = raw.theme_text || '#1A1008'
  const css = deriveThemeCSS(bg, brand, accent, light, text)
  _themeCache = { html: `<style id="lx-theme">${css}</style>`, hash: cspHash(css) }
  return _themeCache
}

export async function fetchSocialSettings(): Promise<SocialSettings> {
  const raw = await fetchRawSettings()
  return {
    instagram_url: raw.instagram_url || '',
    whatsapp_number: raw.whatsapp_number || '',
    bale_link: raw.bale_link || '',
    ita_link: raw.ita_link || '',
    support_phone: raw.support_phone || '',
    support_landline: raw.support_landline || '',
    support_email: raw.support_email || '',
  }
}

// Whitelisted (not raw) so we never leak a future non-public settings field into every page.
const SETTINGS_INJECT_KEYS = [
  'store_name',
  'tagline',
  'instagram_url',
  'whatsapp_number',
  'bale_link',
  'ita_link',
  'support_phone',
  'support_landline',
  'support_email',
  'theme_bg',
  'theme_brand',
  'theme_accent',
  'theme_light',
  'theme_text',
] as const

export async function fetchSettingsScript(): Promise<string> {
  const raw = await fetchRawSettings()
  if (!raw || Object.keys(raw).length === 0) return ''
  const slim: Record<string, string> = {}
  for (const key of SETTINGS_INJECT_KEYS) {
    slim[key] = raw[key] ?? ''
  }
  return jsonIsland('__SETTINGS_INITIAL__', slim)
}

// ── Footer data (categories + collections) ────────────────────────────────────

let _catCache: Array<{ id: string; name: string; image_url?: string }> = []
let _catExpiry = 0
let _catInflight: Promise<Array<{ id: string; name: string; image_url?: string }>> | null = null

export async function fetchCategories(): Promise<
  Array<{ id: string; name: string; image_url?: string }>
> {
  if (_catCache.length && Date.now() < _catExpiry) return _catCache
  if (_catInflight) return _catInflight
  if (!productApiBase) return []
  _catInflight = fetch(`${productApiBase}/categories`)
    .then(async (r) => {
      if (!r.ok) return []
      const data =
        (unwrap(await r.json()) as Array<{ id: string; name: string; image_url?: string }>) ?? []
      _catCache = data
      _catExpiry = Date.now() + 15 * 60 * 1000
      return data
    })
    .catch(() => [])
    .finally(() => {
      _catInflight = null
    })
  return _catInflight
}

let _colCache: Array<{ id: string; slug: string; name_fa: string }> = []
let _colExpiry = 0
let _colInflight: Promise<Array<{ id: string; slug: string; name_fa: string }>> | null = null

export async function fetchFooterCollections(): Promise<
  Array<{ id: string; slug: string; name_fa: string }>
> {
  if (_colCache.length && Date.now() < _colExpiry) return _colCache
  if (_colInflight) return _colInflight
  if (!productApiBase) return []
  _colInflight = fetch(`${productApiBase}/collections`)
    .then(async (r) => {
      if (!r.ok) return []
      const raw = unwrap(await r.json()) as {
        items?: Array<{ id: string; slug: string; name_fa: string }>
      }
      const data = raw?.items ?? []
      _colCache = data
      _colExpiry = Date.now() + 15 * 60 * 1000
      return data
    })
    .catch(() => [])
    .finally(() => {
      _colInflight = null
    })
  return _colInflight
}

export interface FooterData {
  categories: Array<{ id: string; name: string }>
  collections: Array<{ id: string; slug: string; name_fa: string }>
}

export async function fetchFooterData(): Promise<FooterData> {
  const [rawCats, collections] = await Promise.all([fetchCategories(), fetchFooterCollections()])
  // API categories without a local slug have no category page, so they get no footer link.
  const categories = rawCats.flatMap((c) => {
    const local = CATEGORIES.find((cat) => cat.fa === c.name)
    return local ? [{ id: local.id, name: c.name }] : []
  })
  return { categories, collections }
}

export function buildFooterScript(footerData: FooterData): string {
  if (footerData.categories.length === 0 && footerData.collections.length === 0) {
    return ''
  }
  return jsonIsland('__FOOTER_INITIAL__', footerData)
}

// ── Page-specific data fetchers ───────────────────────────────────────────────

interface HomeData {
  lcpPreload: string
  initialScript: string
  /** Passed to the hero as props so its first paint already has the real banner. */
  banners: ApiBanner[]
}
const HOME_DATA_EMPTY: HomeData = { lcpPreload: '', initialScript: '', banners: [] }

let _homeCache: HomeData | null = null
let _homeExpiry = 0
let _homeRefreshInflight: Promise<void> | null = null

function buildHomeData(banners: unknown[]): HomeData {
  const first = banners[0] as { image_url?: string; product?: { image_url?: string } } | undefined
  const firstImg = first?.image_url || first?.product?.image_url

  // Preload the exact resized candidate the hero <img> will fetch. HeroSlider
  // renders after hydration, so without this the preload scanner never sees the
  // LCP image. imagesrcset/imagesizes mirror the <img> so the scanner selects
  // the same imgproxy URL (falls back to a plain href when the CDN is off).
  let lcpPreload = ''
  if (firstImg) {
    const { src, srcSet, sizes } = imgSet(firstImg, {
      widths: [...HERO_LCP.widths],
      sizes: HERO_LCP.sizes,
    })
    lcpPreload = srcSet
      ? `<link rel="preload" as="image" imagesrcset="${srcSet}" imagesizes="${sizes}" fetchpriority="high">`
      : `<link rel="preload" as="image" href="${src}" fetchpriority="high">`
  }

  return {
    initialScript: jsonIsland('__BANNERS_INITIAL__', banners),
    lcpPreload,
    banners: banners as ApiBanner[],
  }
}

export async function fetchHomeData(): Promise<HomeData> {
  if (!storeApiBase) return HOME_DATA_EMPTY

  const now = Date.now()
  if (_homeCache && now < _homeExpiry) return _homeCache

  // Stale-while-revalidate: serve cached banners immediately, refresh in background.
  // The home banner request was previously uncached and untimed — a slow/cold
  // banners API blocked the entire SSR render (the cause of the ~5.7s home response).
  if (_homeCache) {
    _homeExpiry = now + 5 * 60 * 1000
    if (!_homeRefreshInflight) {
      _homeRefreshInflight = fetch(`${storeApiBase}/store/banners`, {
        signal: AbortSignal.timeout(5000),
      })
        .then(async (r) => {
          if (!r.ok) return
          const data = unwrap(await r.json())
          _homeCache = buildHomeData(Array.isArray(data) ? data : [])
          _homeExpiry = Date.now() + 5 * 60 * 1000
        })
        .catch(() => {})
        .finally(() => {
          _homeRefreshInflight = null
        })
    }
    return _homeCache
  }

  try {
    const r = await fetch(`${storeApiBase}/store/banners`, { signal: AbortSignal.timeout(5000) })
    if (!r.ok) return HOME_DATA_EMPTY
    const data = unwrap(await r.json())
    _homeCache = buildHomeData(Array.isArray(data) ? data : [])
    _homeExpiry = Date.now() + 5 * 60 * 1000
    return _homeCache
  } catch {
    return HOME_DATA_EMPTY
  }
}

// ── Homepage carousels + categories + blog (client-side previously, moved to SSR
//    to remove them from the post-hydration critical request chain) ─────────────

// The "new" rail (weekly drop) reads from the shared pool, fetched separately below.
const HOME_CAROUSEL_SLUGS = ['necklaces', 'rings', 'earrings', 'bracelets']

interface SlimProduct {
  id: string
  slug?: string
  title: string
  title_fa?: string
  title_en?: string
  price: string
  old_price?: string
  is_new: boolean
  is_sale: boolean
  category_id: string
  image_url?: string
  stock_count?: number
  rating?: number
  review_count?: number
  colors?: { id: string; name: string; hex_code?: string }[]
  created_at?: string
  /** Quick-add hints for cards (has real sizes / the one in-stock variant). */
  has_sizes?: boolean
  variant_count?: number
  sole_variant_id?: string
}

function slimProduct(p: Record<string, unknown>): SlimProduct {
  return {
    id: p.id as string,
    slug: p.slug as string | undefined,
    title: p.title as string,
    title_fa: p.title_fa as string | undefined,
    title_en: p.title_en as string | undefined,
    price: p.price as string,
    old_price: p.old_price as string | undefined,
    is_new: !!p.is_new,
    is_sale: !!p.is_sale,
    category_id: p.category_id as string,
    image_url: p.image_url as string | undefined,
    // Cards need these to show swatches and ratings; without stock_count the rail
    // can't drop sold-out items.
    stock_count: p.stock_count as number | undefined,
    rating: p.rating as number | undefined,
    review_count: p.review_count as number | undefined,
    colors: p.colors as SlimProduct['colors'],
    created_at: p.created_at as string | undefined,
    has_sizes: p.has_sizes as boolean | undefined,
    variant_count: p.variant_count as number | undefined,
    sole_variant_id: p.sole_variant_id as string | undefined,
  }
}

/** One page of a category's products, slimmed for cards; [] on any failure. */
async function fetchCategoryPage(categoryId: string, limit: number): Promise<SlimProduct[]> {
  try {
    const r = await fetch(`${productApiBase}/products?category_id=${categoryId}&limit=${limit}`, {
      signal: AbortSignal.timeout(3000),
    })
    if (!r.ok) return []
    const data = unwrap(await r.json()) as { items?: Array<Record<string, unknown>> }
    return (data.items ?? []).map(slimProduct).filter(hasPrice)
  } catch {
    return []
  }
}

/** The product page's lower rails, so they're in the HTML instead of 4–5 client requests:
 *  the category list for «محصولات مشابه» and one in-stock piece per paired category for
 *  «با این قطعه ست کنید». Undefined (not []) when unavailable, so the islands fetch on their own. */
async function fetchProductRails(
  productId: string,
  categoryId: string | undefined,
  cats: Array<{ id: string; name: string }>,
  categorySlug: string | null,
): Promise<{ related?: SlimProduct[]; look?: SlimProduct[] }> {
  if (!categoryId) return {}
  const lookIds = lookSlugs(categorySlug ?? '')
    .map((slug) => cats.find((c) => c.name === CATEGORIES.find((l) => l.id === slug)?.fa)?.id)
    .filter((id): id is string => !!id)
  const [related, ...lookPages] = await Promise.all([
    fetchCategoryPage(categoryId, 16),
    ...lookIds.map((id) => fetchCategoryPage(id, 4)),
  ])
  const look = lookPages
    .map((items) => items.find((p) => p.id !== productId && p.stock_count !== 0))
    .filter((p): p is SlimProduct => !!p)
  return { related: related.length ? related : undefined, look: look.length ? look : undefined }
}

async function loadHomeLists(): Promise<HomeInitialData | null> {
  if (!productApiBase && !storeApiBase) return null

  const cats = await fetchCategories()
  const slugToId = new Map<string, string>()
  for (const slug of HOME_CAROUSEL_SLUGS) {
    const local = CATEGORIES.find((c) => c.id === slug)
    const apiId = cats.find((c) => c.name === local?.fa)?.id
    if (apiId) slugToId.set(slug, apiId)
  }

  const carouselFetches = productApiBase
    ? HOME_CAROUSEL_SLUGS.filter((slug) => slugToId.has(slug)).map(async (slug) => {
        // Over-fetch and keep every in-stock row: a rail of sold-out products sells nothing
        // (the API has no in-stock filter), and the home page skips pieces shown higher up.
        const qs = new URLSearchParams({ limit: String(RAIL_FETCH) })
        qs.set('category_id', slugToId.get(slug)!)
        const r = await fetch(`${productApiBase}/products?${qs}`, {
          signal: AbortSignal.timeout(5000),
        })
        if (!r.ok) return [slug, [] as SlimProduct[]] as const
        const data = unwrap(await r.json()) as { items?: Array<Record<string, unknown>> }
        const items = (data.items ?? [])
          .map(slimProduct)
          .filter((p) => !isApiSoldOut(p) && hasPrice(p))
        return [slug, items] as const
      })
    : []

  // Newest in-stock pieces the derived rails (weekly drop, one-offs, seasonal edit) pick from.
  if (productApiBase) {
    carouselFetches.push(
      (async () => {
        const r = await fetch(`${productApiBase}/products?sort=newest&limit=${POOL_FETCH}`, {
          signal: AbortSignal.timeout(5000),
        })
        if (!r.ok) return [POOL_KEY, [] as SlimProduct[]] as const
        const data = unwrap(await r.json()) as { items?: Array<Record<string, unknown>> }
        return [
          POOL_KEY,
          (data.items ?? []).map(slimProduct).filter((p) => !isApiSoldOut(p) && hasPrice(p)),
        ] as const
      })(),
    )
  }

  const blogFetch = storeApiBase
    ? fetch(`${storeApiBase}/store/blog?page=1&page_size=8`, {
        signal: AbortSignal.timeout(5000),
      })
        .then(async (r) => {
          if (!r.ok) return null
          const data = unwrap(await r.json()) as {
            posts?: Array<Record<string, unknown>>
            total?: number
            page?: number
            page_size?: number
          }
          const posts = (data.posts ?? []).map((p) => ({
            id: p.id,
            title: p.title,
            slug: p.slug,
            excerpt: p.excerpt,
            featured_image_url: p.featured_image_url,
            published_at: p.published_at,
          }))
          if (!posts.length) return null
          return {
            posts,
            total: data.total ?? posts.length,
            page: data.page ?? 1,
            page_size: data.page_size ?? 8,
          }
        })
        .catch(() => null)
    : Promise.resolve(null)

  const [carouselResults, blog] = await Promise.all([
    Promise.allSettled(carouselFetches),
    blogFetch,
  ])

  const carousels: Record<string, SlimProduct[]> = {}
  for (const result of carouselResults) {
    if (result.status === 'fulfilled') {
      const [slug, items] = result.value
      if (items.length) carousels[slug] = items
    }
  }

  const categories = cats.length
    ? cats.map((c) => ({ id: c.id, name: c.name, image_url: c.image_url }))
    : undefined

  const hasAny = Object.keys(carousels).length > 0 || !!blog || !!categories
  if (!hasAny) return null

  return {
    categories,
    carousels: Object.keys(carousels).length ? carousels : undefined,
    blog: (blog ?? undefined) as HomeInitialData['blog'],
  }
}

// undefined = nothing cached yet.
let _homeListsCache: HomeInitialData | undefined
let _homeListsExpiry = 0
let _homeListsRefreshInflight: Promise<void> | null = null

/** Lists for the home islands, handed to them as props so SSR renders real content. */
export async function fetchHomeListsData(): Promise<{ data: HomeInitialData | null }> {
  const now = Date.now()
  if (_homeListsCache !== undefined && now < _homeListsExpiry) {
    return { data: _homeListsCache }
  }

  // Stale-while-revalidate, same posture as fetchHomeData: serve the cached lists
  // immediately and refresh in the background so a slow API never blocks SSR.
  if (_homeListsCache !== undefined) {
    _homeListsExpiry = now + 5 * 60 * 1000
    if (!_homeListsRefreshInflight) {
      _homeListsRefreshInflight = loadHomeLists()
        .then((data) => {
          if (data) _homeListsCache = data
          _homeListsExpiry = Date.now() + 5 * 60 * 1000
        })
        .catch(() => {})
        .finally(() => {
          _homeListsRefreshInflight = null
        })
    }
    return { data: _homeListsCache }
  }

  try {
    // Nothing succeeded → null, left uncached so the next request retries instead of
    // freezing on an empty result (the islands then fetch on the client).
    const data = await loadHomeLists()
    if (data) {
      _homeListsCache = data
      _homeListsExpiry = Date.now() + 5 * 60 * 1000
    }
    return { data }
  } catch {
    return { data: null }
  }
}

// ── Gift finder (/gift): the pool its recommendations are ranked from ────────────

/** Same request the gift page makes in the browser (listProducts({ limit: 120 })). */
const GIFT_POOL_LIMIT = 120

export interface GiftInitialData {
  products: SlimProduct[]
  categories: { id: string; name: string }[]
}

let _giftCache: GiftInitialData | null = null
let _giftExpiry = 0

/**
 * The gift finder's product pool and category ids, so the first paint — including a shared
 * «کپی لینک» link — already shows the recommendations instead of skeletons. Slim rows only
 * (the fields cards and ranking read); null when the API is unreachable (the page then
 * fetches on the client, as before).
 */
export async function fetchGiftData(): Promise<GiftInitialData | null> {
  if (!productApiBase) return null
  const now = Date.now()
  if (_giftCache && now < _giftExpiry) return _giftCache
  try {
    const [r, cats] = await Promise.all([
      fetch(`${productApiBase}/products?limit=${GIFT_POOL_LIMIT}`, {
        signal: AbortSignal.timeout(5000),
      }),
      fetchCategories(),
    ])
    if (!r.ok || !cats.length) return _giftCache
    const data = unwrap(await r.json()) as { items?: Array<Record<string, unknown>> }
    _giftCache = {
      products: (data.items ?? []).map(slimProduct).filter((p) => !isApiSoldOut(p) && hasPrice(p)),
      categories: cats.map((c) => ({ id: c.id, name: c.name })),
    }
    _giftExpiry = now + 3 * 60 * 1000
    return _giftCache
  } catch {
    return _giftCache
  }
}

export async function fetchProductData(idOrSlug: string) {
  if (!productApiBase) return { initialData: {}, lcpPreload: '', initialScript: '' }
  try {
    const productRes = await fetch(`${productApiBase}/products/${encodeURIComponent(idOrSlug)}`)
    if (!productRes.ok) {
      return {
        initialData: {},
        lcpPreload: '',
        initialScript: '',
        notFound: productRes.status === 404,
      }
    }
    const product = unwrap(await productRes.json()) as Record<string, unknown>
    // The comments endpoint only accepts the product UUID (a slug returns 400), so it must
    // be fetched after we've resolved the product — pages are reached by slug. Seeding these
    // server-side lets the SSR JSON-LD include `review` for Google, and gives the Reviews
    // island its first page (one STEP in Reviews.tsx) so review text is in the HTML.
    let productComments: unknown[] = []
    // Only set when the request succeeded: undefined tells Reviews to fetch on its own.
    let productCommentsTotal: number | undefined
    const productId = product?.id as string | undefined
    const loadComments = async () => {
      if (!productId) return
      try {
        const commentsRes = await fetch(`${productApiBase}/products/${productId}/comments?limit=8`)
        if (commentsRes.ok) {
          const raw = unwrap(await commentsRes.json()) as { items?: unknown[]; total?: number }
          productComments = raw?.items ?? []
          productCommentsTotal = raw?.total ?? productComments.length
        }
      } catch {
        // Comments are non-critical for the page; ignore fetch failures.
      }
    }
    // Category routes use local slugs (/category/rings); the API only gives a UUID, which
    // maps to a local slug by name — same rule as fetchCategoryData.
    const categoryId = product?.category_id as string | undefined
    const loadRails = async () => {
      const cats = categoryId ? await fetchCategories() : []
      const apiCategory = cats.find((c) => c.id === categoryId)
      const slug = (apiCategory && CATEGORIES.find((c) => c.fa === apiCategory.name)?.id) ?? null
      const rails = productId ? await fetchProductRails(productId, categoryId, cats, slug) : {}
      return { slug, rails }
    }
    const [, { slug: productCategorySlug, rails }] = await Promise.all([
      loadComments(),
      loadRails(),
    ])
    return {
      initialData: {
        product,
        productComments,
        productCommentsTotal,
        productCategorySlug,
        productRelated: rails.related,
        productLook: rails.look,
      },
      initialScript: jsonIsland('__PRODUCT_INITIAL__', product),
      // React already emits a preload for the gallery's first <img> (fetchPriority="high")
      // with the exact imgproxy srcset it will use. A plain href here would download the
      // full-size original as well, competing with the real LCP request.
      lcpPreload: '',
    }
  } catch {
    return { initialData: {}, lcpPreload: '', initialScript: '' }
  }
}

export async function fetchCollectionData(slug: string) {
  if (!productApiBase) return { initialData: {}, lcpPreload: '', initialScript: '' }
  try {
    const r = await fetch(`${productApiBase}/collections/${encodeURIComponent(slug)}`)
    if (!r.ok) {
      return { initialData: {}, lcpPreload: '', initialScript: '', notFound: r.status === 404 }
    }
    const raw = unwrap(await r.json()) as {
      cover_image_url?: string
      products?: Array<{ price?: string }>
    }
    const data = { ...raw, products: (raw?.products ?? []).filter(hasPrice) }
    return {
      initialData: { collection: data },
      initialScript: jsonIsland('__COLLECTION_INITIAL__', data),
      // The cover <img> has fetchPriority="high", so React preloads its resized srcset.
      lcpPreload: '',
    }
  } catch {
    return { initialData: {}, lcpPreload: '', initialScript: '' }
  }
}

/**
 * Adds preview_images (up to three product photos) to the first few collections that
 * have no cover, so their card mosaic renders in the server HTML instead of after a
 * client fetch. Best effort: a failed detail request just leaves the card to fetch.
 */
async function withPreviewImages(list: unknown[]): Promise<unknown[]> {
  const PREVIEW_CARDS = 6
  return Promise.all(
    list.map(async (item, i) => {
      const col = item as { slug?: string; cover_image_url?: string }
      if (i >= PREVIEW_CARDS || col.cover_image_url || !col.slug) return item
      try {
        const r = await fetch(`${productApiBase}/collections/${encodeURIComponent(col.slug)}`, {
          signal: AbortSignal.timeout(1500),
        })
        if (!r.ok) return item
        const detail = unwrap(await r.json()) as {
          products?: Array<{ price?: string; image_url?: string }>
        }
        const preview_images = (detail?.products ?? [])
          .filter(hasPrice)
          .map((p) => p.image_url)
          .filter((u): u is string => !!u)
          .slice(0, 3)
        return { ...col, preview_images }
      } catch {
        return item
      }
    }),
  )
}

export async function fetchCollectionsListData() {
  if (!productApiBase) return { initialData: {}, initialScript: '' }
  try {
    const r = await fetch(`${productApiBase}/collections`)
    if (!r.ok) return { initialData: {}, initialScript: '' }
    const raw = unwrap(await r.json())
    const list = (raw as { items?: unknown[] })?.items ?? (Array.isArray(raw) ? raw : [])
    const items = await withPreviewImages(list)
    return {
      initialData: { collections: items },
      initialScript: jsonIsland('__COLLECTIONS_INITIAL__', items),
    }
  } catch {
    return { initialData: {}, initialScript: '' }
  }
}

export async function fetchBlogPostData(slug: string) {
  if (!storeApiBase) return { initialData: {}, lcpPreload: '', initialScript: '' }
  try {
    const r = await fetch(`${storeApiBase}/store/blog/${encodeURIComponent(slug)}`)
    if (!r.ok) {
      return { initialData: {}, lcpPreload: '', initialScript: '', notFound: r.status === 404 }
    }
    const data = unwrap(await r.json())
    return {
      initialData: { blogPost: data },
      initialScript: jsonIsland('__BLOG_POST_INITIAL__', data),
      // The featured <img> has fetchPriority="high", so React preloads its resized srcset;
      // preloading the original here downloaded a second, full-size copy.
      lcpPreload: '',
    }
  } catch {
    return { initialData: {}, lcpPreload: '', initialScript: '' }
  }
}

let _blogListCache: unknown = null
let _blogListExpiry = 0
let _blogListRefreshInflight: Promise<void> | null = null

export async function fetchBlogListData(page = 1) {
  if (!storeApiBase) return { initialData: {}, initialScript: '' }

  const now = Date.now()
  if (page === 1 && _blogListCache && now < _blogListExpiry) {
    return {
      initialData: { blogList: _blogListCache },
      initialScript: jsonIsland('__BLOG_LIST_INITIAL__', _blogListCache),
    }
  }

  // Stale-while-revalidate for page 1
  if (page === 1 && _blogListCache) {
    _blogListExpiry = now + 2 * 60 * 1000
    if (!_blogListRefreshInflight) {
      _blogListRefreshInflight = fetch(`${storeApiBase}/store/blog?page=1&page_size=12`, {
        signal: AbortSignal.timeout(8000),
      })
        .then(async (r) => {
          if (!r.ok) return
          _blogListCache = unwrap(await r.json())
          _blogListExpiry = Date.now() + 2 * 60 * 1000
        })
        .catch(() => {})
        .finally(() => {
          _blogListRefreshInflight = null
        })
    }
    return {
      initialData: { blogList: _blogListCache },
      initialScript: jsonIsland('__BLOG_LIST_INITIAL__', _blogListCache),
    }
  }

  try {
    const r = await fetch(`${storeApiBase}/store/blog?page=${page}&page_size=12`, {
      signal: AbortSignal.timeout(8000),
    })
    if (!r.ok) return { initialData: {}, initialScript: '' }
    const data = unwrap(await r.json())
    if (page === 1) {
      _blogListCache = data
      _blogListExpiry = Date.now() + 2 * 60 * 1000
    }
    return {
      initialData: { blogList: data },
      initialScript: jsonIsland('__BLOG_LIST_INITIAL__', data),
    }
  } catch {
    return { initialData: {}, initialScript: '' }
  }
}

// Colour list for the category filter. Fetched with the page (not after hydration) so
// the filter panel's colour section is there in the first render — appearing later, it
// pushed the rest of the sticky sidebar down.
let _colorsCache: unknown[] = []
let _colorsExpiry = 0

async function fetchColors(): Promise<unknown[]> {
  if (_colorsCache.length && Date.now() < _colorsExpiry) return _colorsCache
  try {
    const r = await fetch(`${productApiBase}/colors`, { signal: AbortSignal.timeout(5000) })
    if (!r.ok) return _colorsCache
    const data = unwrap(await r.json())
    if (Array.isArray(data)) {
      _colorsCache = data
      _colorsExpiry = Date.now() + 15 * 60 * 1000
    }
  } catch {
    /* the client fetches them instead */
  }
  return _colorsCache
}

export async function fetchCategoryData(slug: string) {
  if (!productApiBase) return { initialData: {}, initialScript: '' }
  const colorsPromise = fetchColors()
  try {
    let apiCategoryId: string | undefined
    if (slug !== 'new') {
      const cats = await fetchCategories()
      const local = CATEGORIES.find((c) => c.id === slug)
      apiCategoryId = cats.find((c) => c.name === local?.fa)?.id
    }
    const qs = new URLSearchParams({ sort: 'newest', limit: '60' })
    if (apiCategoryId) qs.set('category_id', apiCategoryId)
    const r = await fetch(`${productApiBase}/products?${qs}`)
    if (!r.ok) return { initialData: {}, initialScript: '' }
    const data = unwrap(await r.json()) as {
      items?: Array<{ price?: string }>
      next_cursor?: string
    }
    const categoryColors = await colorsPromise
    const initialData = {
      categoryProducts: { ...data, items: (data.items ?? []).filter(hasPrice) },
      categoryResolvedId: apiCategoryId ?? null,
      ...(categoryColors.length ? { categoryColors } : {}),
    }
    return { initialData, initialScript: jsonIsland('__CATEGORY_INITIAL__', initialData) }
  } catch {
    return { initialData: {}, initialScript: '' }
  }
}

// ── Sitemap generation ────────────────────────────────────────────────────────

let _sitemapCache = ''
let _sitemapExpiry = 0

interface BlogPostSummary {
  slug: string
  title: string
  excerpt?: string
  updated_at?: string
  published_at?: string | null
}

async function fetchAllBlogPosts(): Promise<BlogPostSummary[]> {
  if (!storeApiBase) return []
  const all: BlogPostSummary[] = []
  try {
    let page = 1
    let hasMore = true
    while (hasMore) {
      const r = await fetch(`${storeApiBase}/store/blog?page=${page}&page_size=50`)
      if (!r.ok) break
      const posts = (unwrap(await r.json()) as { posts?: BlogPostSummary[] }).posts ?? []
      all.push(...posts)
      hasMore = posts.length === 50
      page++
    }
  } catch {
    /* non-fatal */
  }
  return all
}

let _llmsCache: string | null = null
let _llmsExpiry = 0

/** /llms.txt: the site map for AI tools, with every blog guide listed by title and summary. */
export async function generateLlmsTxt(): Promise<string> {
  if (_llmsCache && Date.now() < _llmsExpiry) return _llmsCache
  const posts = await fetchAllBlogPosts()
  const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim()
  const blogLines = posts.map(
    (p) =>
      `- [${oneLine(p.title)}](${SITE_URL}/blog/${p.slug})${p.excerpt ? `: ${oneLine(p.excerpt)}` : ''}`,
  )
  _llmsCache = `# Luxera — فروشگاه جواهرات فانتزی

> لوکسرا فروشگاه اینترنتی ${CLAIMS.kind} است. ${CLAIMS.curator} گردنبند، انگشتر، دستبند و گوشواره از ${CLAIMS.material}؛ ارسال پس‌کرایه به سراسر ایران (تهران همان روز یا روز بعد) و ${CLAIMS.returns}.

## صفحات اصلی

- [خانه](${SITE_URL}): صفحه اصلی فروشگاه
- [گردنبند](${SITE_URL}/category/necklaces): خرید گردنبند فانتزی زنانه
- [دستبند](${SITE_URL}/category/bracelets): خرید دستبند فانتزی زنانه
- [انگشتر](${SITE_URL}/category/rings): خرید انگشتر فانتزی زنانه
- [گوشواره](${SITE_URL}/category/earrings): خرید گوشواره فانتزی دخترانه
- [ست جواهرات](${SITE_URL}/category/sets): خرید ست جواهرات فانتزی زنانه
- [جدیدترین‌ها](${SITE_URL}/category/new): آخرین محصولات
- [کالکشن‌ها](${SITE_URL}/collections): مجموعه‌های ویژه
- [راهنمای انتخاب هدیه](${SITE_URL}/gift): پیدا کردن هدیه بر اساس مناسبت و بودجه

## راهنماها و مقالات

- [مجله‌ی لوکسرا](${SITE_URL}/blog): همه‌ی مقاله‌ها
${blogLines.join('\n')}

## اطلاعات فروشگاه

- [درباره ما](${SITE_URL}/about)
- [تماس با ما](${SITE_URL}/contact)
- [سوالات متداول](${SITE_URL}/faq)
- [شرایط ارسال و بازگشت](${SITE_URL}/shipping)
- [حریم خصوصی](${SITE_URL}/privacy)
- [شرایط استفاده](${SITE_URL}/terms)
`
  _llmsExpiry = Date.now() + 60 * 60 * 1000
  return _llmsCache
}

export async function generateSitemapXml(): Promise<string> {
  if (_sitemapCache && Date.now() < _sitemapExpiry) return _sitemapCache
  const today = new Date().toISOString().split('T')[0]

  function url(loc: string, priority: string, changefreq: string, lastmod = today): string {
    return `  <url>\n    <loc>${SITE_URL}${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`
  }

  const parts: string[] = [
    url('/', '1.0', 'daily'),
    url('/collections', '0.9', 'weekly'),
    url('/category/necklaces', '0.8', 'daily'),
    url('/category/bracelets', '0.8', 'daily'),
    url('/category/rings', '0.8', 'daily'),
    url('/category/earrings', '0.8', 'daily'),
    url('/category/sets', '0.8', 'daily'),
    url('/category/new', '0.8', 'daily'),
    url('/gift', '0.7', 'weekly'),
    url('/blog', '0.7', 'weekly'),
    url('/about', '0.6', 'monthly'),
    url('/contact', '0.6', 'monthly'),
    url('/faq', '0.5', 'monthly'),
    url('/shipping', '0.5', 'monthly'),
    url('/privacy', '0.3', 'yearly'),
    url('/terms', '0.3', 'yearly'),
  ]

  if (productApiBase) {
    try {
      let cursor = ''
      let hasMore = true
      while (hasMore) {
        const qs = new URLSearchParams({ limit: '500', sort: 'newest' })
        if (cursor) qs.set('after_id', cursor)
        const r = await fetch(`${productApiBase}/products?${qs}`)
        if (!r.ok) break
        const data = unwrap(await r.json()) as {
          items?: Array<{ slug?: string; id: string; updated_at?: string }>
          next_cursor?: string
        }
        for (const p of data.items ?? []) {
          const slug = p.slug ?? p.id
          const lastmod = p.updated_at?.split('T')[0] ?? today
          parts.push(url(`/product/${slug}`, '0.7', 'weekly', lastmod))
        }
        cursor = data.next_cursor ?? ''
        hasMore = !!cursor && (data.items?.length ?? 0) > 0
      }
    } catch {
      /* non-fatal */
    }

    try {
      const r = await fetch(`${productApiBase}/collections`)
      if (r.ok) {
        const data = unwrap(await r.json()) as {
          items?: Array<{ slug: string; created_at?: string }>
        }
        for (const c of data.items ?? []) {
          parts.push(
            url(`/collections/${c.slug}`, '0.8', 'weekly', c.created_at?.split('T')[0] ?? today),
          )
        }
      }
    } catch {
      /* non-fatal */
    }
  }

  for (const p of await fetchAllBlogPosts()) {
    const lastmod = (p.updated_at ?? p.published_at ?? today).split('T')[0]
    parts.push(url(`/blog/${p.slug}`, '0.6', 'monthly', lastmod))
  }

  _sitemapCache = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${parts.join('\n')}\n</urlset>`
  _sitemapExpiry = Date.now() + 60 * 60 * 1000
  return _sitemapCache
}

// ── Revalidation ──────────────────────────────────────────────────────────────

/**
 * Drops every in-memory SSR cache so the next request refetches from the APIs.
 * Called by /api/revalidate when an admin saves something the storefront shows.
 * In-flight refreshes are forgotten too: a request after the reset must not be
 * handed a fetch that started before the admin's write.
 */
export function resetSsrCaches(): void {
  _rawSettingsCache = null
  _themeCache = null
  _themeExpiry = 0
  _settingsRefreshInflight = null
  _catCache = []
  _catExpiry = 0
  _catInflight = null
  _colCache = []
  _colExpiry = 0
  _colInflight = null
  _homeCache = null
  _homeExpiry = 0
  _homeRefreshInflight = null
  _homeListsCache = undefined
  _homeListsExpiry = 0
  _homeListsRefreshInflight = null
  _giftCache = null
  _giftExpiry = 0
  _blogListCache = null
  _blogListExpiry = 0
  _blogListRefreshInflight = null
  _colorsCache = []
  _colorsExpiry = 0
  _sitemapCache = ''
  _sitemapExpiry = 0
  _llmsCache = null
  _llmsExpiry = 0
}
