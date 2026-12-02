/** 'smooth' unless the visitor asked for less motion. A `behavior` passed to scrollTo/scrollBy
 *  overrides the CSS `scroll-behavior: auto` that the reduced-motion rule sets. */
export function scrollBehavior(): ScrollBehavior {
  return typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth'
}
