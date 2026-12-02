import type { APIRoute } from 'astro'
import { isIranianIp } from '../../lib/iranIp'

// ArvanCloud puts the visitor's address in ar-real-ip; the host nginx and Docker add
// their own hops to x-forwarded-for, so that header's first entry is only a fallback.
function visitorIp(request: Request, clientAddress: string | undefined): string {
  const h = request.headers
  return (
    h.get('ar-real-ip') ||
    h.get('x-real-ip') ||
    h.get('x-forwarded-for')?.split(',')[0] ||
    clientAddress ||
    ''
  ).trim()
}

/** `{ ir: true | false | null }`: is the visitor connecting from an Iranian network. */
export const GET: APIRoute = ({ request, clientAddress }) => {
  let address: string | undefined
  try {
    address = clientAddress
  } catch {
    // clientAddress throws when the adapter can't tell (e.g. some dev setups).
  }
  const ip = visitorIp(request, address)
  const ir = ip ? isIranianIp(ip) : null
  return new Response(JSON.stringify({ ir }), {
    headers: {
      'Content-Type': 'application/json',
      // Per-visitor answer: never let the CDN or the browser reuse it.
      'Cache-Control': 'private, no-store, max-age=0',
      'CDN-Cache-Control': 'no-store',
      Vary: '*',
    },
  })
}
