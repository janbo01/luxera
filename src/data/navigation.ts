export interface NavLink {
  to: string
  label: string
  accent?: boolean
}

/** One name per destination, read by the header, menu, footer, home and breadcrumbs. */
export const LABELS = {
  newArrivals: 'تازه‌ترین‌ها',
  collections: 'کالکشن‌ها',
  blog: 'مجله',
  gift: 'راهنمای هدیه',
} as const

/**
 * Page titles (the part before «| Luxera · لوکسرا») for pages the nav links to. They start with
 * the nav label, so the tab, the search result and the menu all call the page the same thing.
 */
export const PAGE_TITLES = {
  collections: `${LABELS.collections}؛ جواهرات فانتزی منتخب لوکسرا`,
  blog: `${LABELS.blog}؛ راهنمای جواهرات فانتزی و مد لوکسرا`,
} as const

export const NAV_LINKS: NavLink[] = [
  { to: '/category/new', label: LABELS.newArrivals, accent: true },
  { to: '/collections', label: LABELS.collections },
  { to: '/category/necklaces', label: 'گردنبند' },
  { to: '/category/bracelets', label: 'دستبند' },
  { to: '/category/rings', label: 'انگشتر' },
  { to: '/category/earrings', label: 'گوشواره' },
  { to: '/category/sets', label: 'ست' },
  { to: '/gift', label: LABELS.gift },
  { to: '/blog', label: LABELS.blog },
]

/** Second group in the mobile menu: help pages that otherwise live only in the footer. */
export const HELP_LINKS: NavLink[] = [
  { to: '/shipping', label: 'ارسال و بازگشت' },
  { to: '/faq', label: 'پرسش‌های متداول' },
  { to: '/about', label: 'درباره‌ی لوکسرا' },
  { to: '/contact', label: 'تماس با ما' },
]

/** Category pages that live inside the mega-menu on desktop (everything but "new"). */
export const isCategoryLink = (l: NavLink): boolean =>
  l.to.startsWith('/category/') && l.to !== '/category/new'
