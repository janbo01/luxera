import type { APIRoute } from 'astro'

const PAYMENT_API = import.meta.env.PUBLIC_PAYMENT_API as string

/**
 * Gateways only accept a callback on the store's registered domain (luxera.ir), so the
 * buyer returns here and is passed on, query intact, to the payment service, which
 * verifies the payment and redirects to /payment/result.
 */
export const GET: APIRoute = ({ params, url }) => {
  const provider = params.provider ?? ''
  if (!/^[a-z0-9_-]{1,32}$/.test(provider)) {
    return Response.redirect(new URL('/payment/result?status=unknown', url), 302)
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: `${PAYMENT_API}/payments/callback/${provider}${url.search}`,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
    },
  })
}
