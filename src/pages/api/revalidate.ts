import { timingSafeEqual } from 'node:crypto'
import type { APIRoute } from 'astro'
import { purgeCdnPages } from '../../lib/cdnPurge'
import { resetSsrCaches } from '../../lib/ssr'

// The backends call this right after an admin write (category image, banner,
// theme) so the change shows without waiting out the SSR cache TTLs.
const token = (typeof process !== 'undefined' && process.env.REVALIDATE_TOKEN) || ''

function authorized(header: string | null): boolean {
  if (!token || !header) return false
  const a = Buffer.from(header)
  const b = Buffer.from(token)
  return a.length === b.length && timingSafeEqual(a, b)
}

export const POST: APIRoute = ({ request }) => {
  if (!token) return new Response(null, { status: 404 })
  if (!authorized(request.headers.get('x-revalidate-token'))) {
    return new Response(null, { status: 401 })
  }
  resetSsrCaches()
  // Not awaited: the caller only needs to know the caches were dropped.
  void purgeCdnPages()
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
}
