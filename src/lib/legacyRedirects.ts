// Deleted or renamed content that Google still has indexed. Each URL is 301'd to the
// page that replaced it so its ranking carries over; anything unmatched returns a real
// 404 instead of an empty 200 page (which Search Console reports as a soft 404).

const BLOG_RULES: Array<[RegExp, string]> = [
  [/^best-tarnish-resistant-/, 'best-tarnish-resistant-jewelry-material'],
  [/^necklace-selection-face-shape-neck-length/, 'necklace-selection-face-shape-neck-length'],
  [
    /^(gold-rose-?gold-silver-plating-difference|differences?-(in-)?gold-rose-?gold-silver-coating)/,
    'differences-in-gold-rose-gold-silver-coating',
  ],
  [/^(how-to-)?style-fancy-jewelry-with-cloth/, 'how-to-style-fancy-jewelry-with-clothes'],
  [
    /^(why-gold-plating-fades|why-do-gold-coatings|why-do-gold-plated|gold-coating-fantasy-jewelry)/,
    'why-do-gold-plated-fancy-jewelry-tarnish',
  ],
  [
    /^(online-fancy-jewelry-buying|buying-fancy-jewelry-online)/,
    'buying-fancy-jewelry-online-guide',
  ],
  [
    /^(best-jewelry-gifts|best-fancy-jewelry-gifts|jewelry-gift-selection|jewelry-gift-guide)/,
    'jewelry-gift-guide-occasion-recipient',
  ],
  // The trends post is rewritten each season, so it lives at one undated slug. Its old
  // slug, jewelry-trends-fall-2023, matches this rule and redirects once the post is
  // renamed to jewelry-trends in admin. Until then the old slug still resolves (rules only
  // run on a 404), and /blog/jewelry-trends stays a 404, because a rule never redirects a
  // slug to itself.
  [
    /^(\d{4}-fancy-jewelry-trends|fancy-jewelry-trends|jewelry-trends|this-season-fancy-jewelry-trends)/,
    'jewelry-trends',
  ],
]

const PRODUCT_REDIRECTS: Record<string, string> = {
  'marina-starfish-necklaces': 'marina-starfish-necklace',
  'scarlet-horn-drop-earrings': 'long-red-pepper-drop-earrings',
  'ivory-glow-crescent-hoops': 'cream-c-shaped-hoop-earrings',
  'pearl-beads-necklace': 'pearl-shell-necklace',
  'van-cleef': 'green-clover-pendant-necklace',
  // Renamed by their design, without the jewellery brand they resembled.
  'van-cleef-bracelet': 'double-chain-clover-bracelet',
  'van-cleef-clover-necklace': 'five-flower-station-necklace',
  'van-cleef-necklace': 'green-clover-pendant-necklace',
  // "earings" spelling fixed.
  'cherry-kiss-earings': 'cherry-kiss-earrings',
  'cherry-pearl-earings': 'cherry-pearl-earrings',
  'strawberry-earings': 'strawberry-earrings',
  'strawberry-noir-earings': 'strawberry-noir-earrings',
  // violet-grape-drop-earrings became violet-cluster-drop-earrings on 2026-12-21, but needs
  // no entry here: Iran's URL filter matches "rape" in "grape" and redirects the old URL at
  // the CDN, so the request never gets here. Keep "rape" out of every slug.
}

/** Replacement slug for a blog post that no longer exists, or null. */
export function legacyBlogSlug(slug: string): string | null {
  const rule = BLOG_RULES.find(([pattern]) => pattern.test(slug))
  return rule && rule[1] !== slug ? rule[1] : null
}

/** Replacement slug for a product that no longer exists, or null. */
export function legacyProductSlug(slug: string): string | null {
  return PRODUCT_REDIRECTS[slug] ?? null
}
