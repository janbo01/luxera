export const SITE_NAME = 'Luxera · لوکسرا'

// Google cuts titles at about 600px, roughly 60–70 characters; Ahrefs flags anything over 70.
const TITLE_MAX = 70

/**
 * The page's <title>: "page | Luxera · لوکسرا". A long product or post name keeps its words
 * and gives up the brand instead: first the English half, then the whole suffix.
 */
export function pageTitle(title?: string): string {
  if (!title) return SITE_NAME
  for (const brand of [SITE_NAME, 'لوکسرا']) {
    const full = `${title} | ${brand}`
    if (full.length <= TITLE_MAX) return full
  }
  return title
}
