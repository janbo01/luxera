import type { APIRoute } from 'astro'
import { generateLlmsTxt } from '../lib/ssr'

export const GET: APIRoute = async () => {
  const txt = await generateLlmsTxt()
  return new Response(txt, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
