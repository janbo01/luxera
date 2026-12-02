import { CATEGORIES } from '../data/categories'

const SITE_URL = 'https://luxera.ir'
const ARVAN_DOMAIN = 'luxera.ir'

const apiKey = (typeof process !== 'undefined' && process.env.ARVAN_API_KEY) || ''

/** Pages that render categories, banners or theme colours from the SSR caches. */
function pagesToPurge(): string[] {
  return [
    `${SITE_URL}/`,
    `${SITE_URL}/collections`,
    ...CATEGORIES.map((c) => `${SITE_URL}/category/${c.id}`),
  ]
}

/**
 * Purges those pages from the ArvanCloud CDN, so an admin change is not
 * hidden behind a stale cached copy. A no-op without ARVAN_API_KEY. Only
 * named pages are purged — never "all", which would also evict every image
 * on the image subdomains.
 */
export async function purgeCdnPages(): Promise<void> {
  if (!apiKey) return
  const auth = apiKey.startsWith('Apikey ') ? apiKey : `Apikey ${apiKey}`
  try {
    const r = await fetch(
      `https://napi.arvancloud.ir/cdn/4.0/domains/${ARVAN_DOMAIN}/caching/purge`,
      {
        method: 'POST',
        headers: { Authorization: auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ purge: 'individual', purge_urls: pagesToPurge() }),
        signal: AbortSignal.timeout(8000),
      },
    )
    if (!r.ok) console.warn(`[revalidate] ArvanCloud purge returned ${r.status}`) // eslint-disable-line no-console
  } catch (err) {
    console.warn('[revalidate] ArvanCloud purge failed', err) // eslint-disable-line no-console
  }
}
