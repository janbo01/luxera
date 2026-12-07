/** Which other categories pair naturally with the one being viewed («با این قطعه ست کنید»). */
const PAIRS: Record<string, string[]> = {
  necklaces: ['earrings', 'bracelets'],
  earrings: ['necklaces', 'rings'],
  rings: ['bracelets', 'earrings'],
  bracelets: ['rings', 'necklaces'],
}
const DEFAULT_PAIRS = ['necklaces', 'earrings']

/** Local category slugs to pick one piece from each, for a product in `currentSlug`. */
export const lookSlugs = (currentSlug: string): string[] =>
  (PAIRS[currentSlug] ?? DEFAULT_PAIRS).filter((slug) => slug !== currentSlug)
