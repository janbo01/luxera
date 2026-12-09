/**
 * Structured-data switches that depend on facts outside the code.
 *
 * Product reviews: Google only allows review / aggregateRating markup for reviews written
 * by real customers. The 60 live reviews (one per product, all posted on 2026-06-09 and
 * 2026-07-11) haven't been confirmed as coming from real orders, so the markup is off. The
 * reviews still show on the page. Turn this back on only once the comments table holds
 * reviews from real buyers of each product.
 */
export const PUBLISH_REVIEW_MARKUP = false
