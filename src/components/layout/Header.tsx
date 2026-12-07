import { createPortal } from 'react-dom'
import { type FC, Fragment, useState, useEffect, useRef, useCallback } from 'react'
import { Pause, Play } from 'lucide-react'
import { useNavigate } from '../../hooks/useNavigate'
import Icon from '../icons/Icon'
import CategoryIcon from '../icons/CategoryIcon'
import Wordmark from '../shared/Wordmark'
import LogoMark from '../shared/LogoMark'
import CountBadge from '../shared/CountBadge'
import { groupPhone, toFa, toLatinDigits } from '../../utils/format'
import { useCartStore, selectTotalQty } from '../../store/cartStore'
import { useWishlistStore, selectWishlistCount } from '../../store/wishlistStore'
import { useAuthStore } from '../../store/authStore'
import { useSearchStore } from '../../store/searchStore'
import { useUIStore } from '../../store/uiStore'
import { useSettingsStore } from '../../store/settingsStore'
import { useDialog } from '../../hooks/useDialog'
import { useHydrated } from '../../hooks/useHydrated'
import { usePathname } from '../../hooks/usePathname'
import { HELP_LINKS, LABELS, NAV_LINKS, isCategoryLink, type NavLink } from '../../data/navigation'
import { CATEGORIES } from '../../data/categories'
import { CLAIMS } from '../../data/claims'
import { SHIPPING_LABEL } from '../../data/shipping'

const ANNOUNCEMENTS = [`ارسال ${SHIPPING_LABEL} به سراسر ایران`, CLAIMS.returns, CLAIMS.material]

/** One quiet line on every screen size. It rotates the store promises (once each, here only);
 *  the support phone sits at the start edge on wider screens. Rotation pauses while the
 *  pointer or keyboard is on the bar, and the pause control stops it for good. */
function AnnouncementBar() {
  const supportMobile = useSettingsStore((s) => s.support_phone)
  const supportLandline = useSettingsStore((s) => s.support_landline)
  const supportPhones = [supportLandline, supportMobile].filter(Boolean)
  const [i, setI] = useState(0)
  const [stopped, setStopped] = useState(false)
  const [held, setHeld] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const apply = () => setReducedMotion(mq.matches)
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])
  const autoplay = !reducedMotion && !stopped && !held
  useEffect(() => {
    if (!autoplay) return
    const t = window.setInterval(() => setI((n) => (n + 1) % ANNOUNCEMENTS.length), 4000)
    return () => window.clearInterval(t)
  }, [autoplay])
  return (
    <div
      className="focus-hide bg-plum-2 text-[var(--color-petal)] text-[13px]"
      role="status"
      aria-live="off"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false)
      }}
    >
      <div
        className={`relative flex items-center justify-center h-11 px-14 max-w-[1480px] mx-auto md:px-[var(--pad)] ${reducedMotion ? 'max-lg:pe-24 max-lg:ps-4' : ''}`}
      >
        {supportPhones.length ? (
          <span className="absolute start-4 md:start-[var(--pad)] max-md:hidden">
            تماس:{' '}
            {supportPhones.map((p, n) => (
              <Fragment key={p}>
                {n > 0 && (
                  <span aria-hidden="true" className="mx-2 opacity-60 max-lg:hidden">
                    ·
                  </span>
                )}
                {/* Two numbers don't fit beside the centred promise until lg; md shows the first. */}
                <span dir="ltr" className={n > 0 ? 'max-lg:hidden' : undefined}>
                  {groupPhone(p)}
                </span>
              </Fragment>
            ))}
          </span>
        ) : null}
        {reducedMotion ? (
          // No rotation: wide screens show every promise at once; narrower ones step
          // through them with the buttons at the end edge.
          <>
            <span className="text-center max-lg:hidden">
              {ANNOUNCEMENTS.map((a, n) => (
                <Fragment key={a}>
                  {n > 0 && (
                    <span aria-hidden="true" className="mx-3 opacity-60">
                      ·
                    </span>
                  )}
                  {a}
                </Fragment>
              ))}
            </span>
            {/* Changes only when the visitor steps, so it may speak. */}
            <span className="text-center lg:hidden truncate min-w-0" aria-live="polite">
              {ANNOUNCEMENTS[i]}
            </span>
            <span className="lg:hidden absolute end-1 top-1/2 -translate-y-1/2 flex">
              <button
                type="button"
                className="w-11 h-11 grid place-items-center rounded-full text-petal/80 transition-colors duration-[var(--dur-fast)] hover:text-petal hover:bg-white/10"
                onClick={() => setI((n) => (n - 1 + ANNOUNCEMENTS.length) % ANNOUNCEMENTS.length)}
                aria-label="اعلان قبلی"
              >
                <Icon name="chevron-right" size={14} />
              </button>
              <button
                type="button"
                className="w-11 h-11 grid place-items-center rounded-full text-petal/80 transition-colors duration-[var(--dur-fast)] hover:text-petal hover:bg-white/10"
                onClick={() => setI((n) => (n + 1) % ANNOUNCEMENTS.length)}
                aria-label="اعلان بعدی"
              >
                <Icon name="chevron-left" size={14} />
              </button>
            </span>
          </>
        ) : (
          <span key={i} className="animate-overlay-in text-center">
            {ANNOUNCEMENTS[i]}
          </span>
        )}
        {!reducedMotion && (
          <button
            type="button"
            className="absolute end-1 top-1/2 -translate-y-1/2 w-11 h-11 grid place-items-center rounded-full text-petal/80 transition-colors duration-[var(--dur-fast)] hover:text-petal hover:bg-white/10"
            onClick={() => setStopped((v) => !v)}
            aria-label={stopped ? 'پخش اعلان‌ها' : 'توقف اعلان‌ها'}
          >
            {stopped ? <Play size={14} strokeWidth={1.8} /> : <Pause size={14} strokeWidth={1.8} />}
          </button>
        )}
      </div>
    </div>
  )
}

function NavLinkItem({
  to,
  label,
  accent,
  onClick,
  mobile,
  active,
}: NavLink & { onClick?: () => void; mobile?: boolean; active?: boolean }) {
  const cls = mobile
    ? `flex items-center justify-between gap-3 px-6 h-14 text-[16px] border-b border-rule transition-colors duration-[var(--dur-fast)] hover:bg-bg-2 active:bg-bg-2 ${
        active
          ? 'text-plum font-medium bg-bg-2 shadow-[inset_-3px_0_0_var(--color-plum)]'
          : accent
            ? 'text-copper-dark font-medium'
            : 'text-ink'
      }`
    : // h-11 gives every desktop link a 44px hit area; the underline sits inside it.
      `relative inline-flex items-center h-11 transition-colors duration-[var(--dur-fast)] hover:text-plum after:absolute after:inset-x-0 after:bottom-2 after:h-px after:bg-plum after:origin-right after:transition-transform after:duration-[var(--dur-panel)] hover:after:scale-x-100 ${
        active
          ? 'text-plum font-medium after:scale-x-100'
          : accent
            ? 'text-copper-dark font-medium after:scale-x-0'
            : 'text-ink after:scale-x-0'
      }`
  return (
    <a
      key={to}
      href={to}
      className={cls}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
    >
      {label}
      {mobile && <Icon name="chevron-left" size={16} className="text-muted shrink-0" />}
    </a>
  )
}

/** Category pages share a prefix, so match the section rather than the exact path. */
function isActive(pathname: string, to: string): boolean {
  return pathname === to || pathname.startsWith(`${to}/`)
}

const MEGA_CATS = CATEGORIES.filter((c) => !['new', 'bridal', 'mens'].includes(c.id))
const DESKTOP_LINKS = NAV_LINKS.filter((l) => !isCategoryLink(l))

/** Mobile menu: shop, then categories, then help — each under its own label. */
const MENU_GROUPS = [
  {
    label: 'خرید',
    links: DESKTOP_LINKS.filter((l) => l.to === '/category/new' || l.to === '/collections'),
  },
  { label: 'دسته‌بندی‌ها', links: NAV_LINKS.filter(isCategoryLink) },
  { label: 'بیشتر', links: DESKTOP_LINKS.filter((l) => l.to === '/gift' || l.to === '/blog') },
  { label: 'راهنما', links: HELP_LINKS },
]

/** Desktop "all categories" panel. Opens on click or hover; Escape and outside clicks close it. */
function MegaMenu({
  headerRef,
  active,
  activePath,
}: {
  headerRef: React.RefObject<HTMLElement | null>
  active: boolean
  activePath: string
}) {
  const [open, setOpen] = useState(false)
  const [top, setTop] = useState(78)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)
  // Opened from the keyboard: focus moves into the panel, which is portalled after the footer.
  const focusOnOpen = useRef(false)

  const show = useCallback(() => {
    window.clearTimeout(timer.current)
    setTop(headerRef.current?.getBoundingClientRect().bottom ?? 78)
    setOpen(true)
  }, [headerRef])
  const hideSoon = useCallback(() => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOpen(false), 140)
  }, [])

  useEffect(() => {
    if (!open) return
    if (focusOnOpen.current) {
      focusOnOpen.current = false
      panelRef.current?.querySelector<HTMLElement>('a')?.focus()
    }
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (!panelRef.current?.contains(t) && !triggerRef.current?.contains(t)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  // The panel sits at the end of <body>, so Tab out of it would land after the footer:
  // send it back to the header, before or after the trigger.
  const onPanelKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !panelRef.current) return
    const links = Array.from(panelRef.current.querySelectorAll<HTMLElement>('a'))
    const first = links[0]
    const last = links[links.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      setOpen(false)
      const nav = triggerRef.current?.closest('nav')
      const items = nav ? Array.from(nav.querySelectorAll<HTMLElement>('a, button')) : []
      const next = items[items.indexOf(triggerRef.current!) + 1]
      ;(next ?? triggerRef.current)?.focus()
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls="mega-panel"
        onClick={(e) => {
          if (open) return setOpen(false)
          focusOnOpen.current = e.detail === 0
          show()
        }}
        onMouseEnter={() => window.matchMedia('(hover:hover)').matches && show()}
        onMouseLeave={hideSoon}
        className={`inline-flex items-center gap-1.5 h-11 cursor-pointer transition-colors duration-[var(--dur-fast)] hover:text-plum ${active || open ? 'text-plum font-medium' : 'text-ink'}`}
      >
        دسته‌بندی‌ها
        <Icon
          name="chevron-down"
          size={14}
          className={`transition-transform duration-[var(--dur-fast)] ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open &&
        createPortal(
          <div
            id="mega-panel"
            ref={panelRef}
            dir="rtl"
            onMouseEnter={show}
            onMouseLeave={hideSoon}
            onKeyDown={onPanelKeyDown}
            style={{ top }}
            className="fixed inset-x-0 z-[calc(var(--z-header)-1)] bg-bg border-b border-rule shadow-[0_24px_48px_-24px_color-mix(in_srgb,var(--color-ink)_30%,transparent)] animate-panel-drop"
          >
            <div className="max-w-[1480px] mx-auto px-[var(--pad)] py-6 grid grid-cols-[1fr_240px] gap-10">
              <ul className="m-0 p-0 list-none grid grid-cols-3 gap-x-6 gap-y-1 content-start">
                {MEGA_CATS.map((c) => (
                  <li key={c.id}>
                    <a
                      href={`/category/${c.id}`}
                      aria-current={activePath === `/category/${c.id}` ? 'page' : undefined}
                      className="group flex items-center gap-3.5 rounded-[var(--radius)] p-2 min-h-14 aria-[current=page]:bg-bg-2 transition-colors duration-[var(--dur-fast)] hover:bg-bg-2"
                    >
                      <span className="w-12 h-12 shrink-0 rounded-full bg-plate grid place-items-center text-ink transition-colors duration-[var(--dur-fast)] group-hover:text-plum">
                        <CategoryIcon id={c.id} size={24} />
                      </span>
                      <span className="text-[15px] text-ink transition-colors duration-[var(--dur-fast)] group-hover:text-plum">
                        {c.fa}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
              <div className="border-s border-rule ps-8 flex flex-col gap-1 text-[14.5px]">
                <span className="label-fa mb-2">میانبرها</span>
                {[
                  ['/category/new', LABELS.newArrivals],
                  ['/collections', LABELS.collections],
                  ['/gift', LABELS.gift],
                  ['/wishlist', 'علاقه‌مندی‌های من'],
                ].map(([to, label]) => (
                  <a
                    key={to}
                    href={to}
                    className="min-h-11 inline-flex items-center text-ink-2 hover:text-plum"
                  >
                    {label}
                  </a>
                ))}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

const ICON_BTN =
  'w-[48px] h-[48px] rounded-full grid place-items-center text-ink transition-colors duration-[var(--dur-fast)] hover:bg-bg-2 relative border-none bg-transparent cursor-pointer [&>svg]:w-[18px] [&>svg]:h-[18px]'

const Header: FC = () => {
  const hydrated = useHydrated()
  const supportPhone = useSettingsStore((s) => s.support_phone || s.support_landline)
  const cartCount = useCartStore(selectTotalQty)
  const openCart = useCartStore((s) => s.openCart)
  const wishCount = useWishlistStore(selectWishlistCount)
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  const openSearch = useSearchStore((s) => s.open)
  const openLogin = useUIStore((s) => s.openLogin)
  const navigate = useNavigate()
  const pathname = usePathname()
  // The server has no pathname for this persisted island, so active state only
  // appears after hydration — otherwise SSR and the first client render disagree.
  const activePath = hydrated ? pathname : ''
  // Where BottomNav steps aside (listings, in-stock product pages) its search tab goes with it;
  // the phone header then carries a search button so search stays one tap away. Mirrors
  // BottomNav's own condition.
  const buyBarActive = useUIStore((s) => s.buyBarActive)
  const phoneSearch =
    activePath.startsWith('/category/') || (activePath.startsWith('/product/') && buyBarActive)
  const [menuOpen, setMenuOpen] = useState(false)
  // Compact header once the visitor scrolls. Two thresholds (hysteresis) stop it flickering
  // between sizes when the scroll position sits right on the boundary.
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const y = window.scrollY
        setScrolled((was) => (was ? y > 40 : y > 120))
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])
  const handleAccountClick = useCallback(() => {
    if (isLoggedIn) navigate('/account')
    else openLogin()
  }, [isLoggedIn, navigate, openLogin])

  // Platform is only knowable in the browser; ⌘K is the SSR/first-render default.
  const shortcutHint =
    hydrated && !/Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent)
      ? 'Ctrl K'
      : '⌘K'

  const closeMenu = useCallback(() => setMenuOpen(false), [])

  // `inert` makes the closed drawer invisible to keyboard and assistive tech,
  // fixing the aria-hidden + focusable-descendants accessibility violation.
  const drawerRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const headerRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (drawerRef.current) drawerRef.current.inert = !menuOpen
  }, [menuOpen])
  useDialog(drawerRef, menuOpen, closeMenu, { keep: [overlayRef] })

  return (
    <>
      <AnnouncementBar />

      {/* Compact on scroll by transform only: the bar keeps its 78px (64px phone) layout
          box and slides up 18px (8px) under the top edge, its contents slide back down by
          half so they stay centred in the 60px (56px) that remains. Animating the height
          instead moved the page under the sticky bar and the items inside it — both counted
          as layout shifts. overflow-x-clip (not hidden) so the shifted row isn't scrollable. */}
      <header
        ref={headerRef}
        className={`vt-site-header sticky top-0 z-[var(--z-header)] bg-bg/86 backdrop-saturate-[160%] backdrop-blur-[14px] border-b border-rule overflow-x-clip transition-transform duration-[var(--dur-panel)] ease-[var(--ease-lux)] ${scrolled ? '-translate-y-[18px] max-[720px]:-translate-y-[8px]' : ''}`}
      >
        {/* dir="ltr" keeps logo physically left, actions physically right regardless of page RTL */}
        <div
          className={`relative flex items-center justify-between px-[var(--pad)] gap-3 max-w-[1480px] mx-auto h-[78px] max-[720px]:h-[64px] transition-transform duration-[var(--dur-panel)] ease-[var(--ease-lux)] ${scrolled ? 'translate-y-[9px] max-[720px]:translate-y-[4px]' : ''}`}
          dir="ltr"
        >
          {/* Logo — left */}
          <a
            href="/"
            className="flex items-center gap-2.5 shrink-0 min-h-[48px]"
            onClick={closeMenu}
            aria-label="Luxera لوکسرا، صفحه‌ی اصلی"
          >
            <LogoMark
              className={`h-[38px] w-auto text-gold origin-right transition-transform duration-[var(--dur-panel)] ease-[var(--ease-lux)] ${scrolled ? 'scale-[0.842]' : ''}`}
            />
            <div className="flex flex-col leading-none gap-[3px]">
              <Wordmark weight={500} tracking={0.02} className="text-[27px] text-ink" />
              <span className="text-[12px] text-muted">لوکسرا</span>
            </div>
          </a>

          {/* Desktop nav — centered, RTL for Persian text */}
          <nav
            className="focus-hide flex-1 flex justify-center max-[1100px]:hidden gap-[22px] items-center text-[14.5px] font-normal min-w-0"
            dir="rtl"
            aria-label="منوی اصلی"
          >
            {DESKTOP_LINKS.map((link) => (
              <Fragment key={link.to}>
                <NavLinkItem {...link} active={isActive(activePath, link.to)} />
                {link.to === '/collections' && (
                  <MegaMenu
                    headerRef={headerRef}
                    active={activePath.startsWith('/category/') && activePath !== '/category/new'}
                    activePath={activePath}
                  />
                )}
              </Fragment>
            ))}
          </nav>

          {/* Actions — right */}
          <div className="flex items-center gap-1 shrink-0">
            {/* Checkout only: reassurance instead of navigation. */}
            <span
              className="focus-only items-center gap-2 h-11 px-3 max-sm:px-1.5 text-[13px] text-ink-2"
              dir="rtl"
            >
              <Icon name="lock" size={15} />
              پرداخت امن
            </span>
            <a
              href="/"
              className="focus-only items-center gap-1.5 h-11 px-3 max-sm:px-2 rounded-full text-[13px] text-ink-2 hover:bg-bg-2 whitespace-nowrap"
              dir="rtl"
            >
              <span className="max-sm:hidden">بازگشت به</span> فروشگاه
            </a>
            <div className="focus-hide contents">
              {/* Search bar — desktop */}
              <button
                className="flex items-center gap-2 h-11 ps-4 pe-2.5 me-1 bg-bg-2 rounded-full cursor-pointer text-sm text-ink-2 min-w-[210px] border border-rule font-[inherit] transition-colors duration-[var(--dur-fast)] hover:bg-plate max-[720px]:hidden [&>svg]:w-3.5 [&>svg]:h-3.5 [&>svg]:shrink-0"
                onClick={openSearch}
                // No aria-label: the name comes from the visible text and shortcut hint, so
                // voice-control users can say what they see (WCAG 2.5.3).
                dir="rtl"
              >
                <Icon name="search" size={16} strokeWidth={1.6} />
                <span>جست‌وجو در فروشگاه…</span>
                {/* Both labels share one grid cell, so the pill is as wide as the wider one
                    from the first paint: swapping ⌘K → Ctrl K after hydration (Windows,
                    Linux) widened the button and nudged the centred nav on every page. */}
                <kbd
                  className="ms-auto inline-grid items-center h-6 px-2 rounded-full border border-rule bg-bg text-[12px] leading-none text-ink-2 [font-family:ui-sans-serif,system-ui,sans-serif]"
                  dir="ltr"
                >
                  {(['⌘K', 'Ctrl K'] as const).map((label) => (
                    <span
                      key={label}
                      className={`col-start-1 row-start-1 text-center ${label === shortcutHint ? '' : 'invisible'}`}
                      aria-hidden={label !== shortcutHint}
                    >
                      {label}
                    </span>
                  ))}
                </kbd>
              </button>

              {/* Search — phones, only where BottomNav (and its search tab) is hidden */}
              {phoneSearch && (
                <button
                  type="button"
                  className={`${ICON_BTN} min-[721px]:hidden`}
                  onClick={openSearch}
                  aria-label="جست‌وجو"
                >
                  <Icon name="search" size={18} strokeWidth={1.6} />
                </button>
              )}

              {/* Account — hidden on mobile (in BottomNav) */}
              <button
                className={`${ICON_BTN} max-[720px]:hidden`}
                onClick={handleAccountClick}
                aria-label={hydrated && isLoggedIn ? 'حساب من' : 'ورود'}
              >
                <Icon name="user" size={18} strokeWidth={1.6} />
              </button>

              {/* Wishlist — hidden on mobile (in BottomNav) */}
              <a
                href="/wishlist"
                className={`${ICON_BTN} max-[720px]:hidden`}
                aria-label={
                  hydrated && wishCount > 0
                    ? `علاقه‌مندی‌ها، ${toFa(wishCount)} قطعه`
                    : 'علاقه‌مندی‌ها'
                }
              >
                <Icon name="heart" size={18} strokeWidth={1.6} />
                <CountBadge count={hydrated ? wishCount : 0} className="top-1.5 end-1.5" />
              </a>

              <button
                className={ICON_BTN}
                onClick={openCart}
                aria-label={
                  hydrated && cartCount > 0 ? `سبد خرید، ${toFa(cartCount)} قطعه` : 'سبد خرید'
                }
              >
                <Icon name="bag" size={18} strokeWidth={1.6} />
                <CountBadge count={hydrated ? cartCount : 0} className="top-1.5 end-1.5" />
              </button>
            </div>
            {/* Hamburger — mobile only, right side */}
            <button
              className="focus-hide flex min-[1100px]:hidden items-center justify-center w-[48px] h-[48px] text-ink -me-1"
              onClick={() => setMenuOpen(true)}
              aria-label="منو"
              aria-expanded={menuOpen}
              aria-controls="mobile-drawer"
            >
              <Icon name="menu" size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile overlay — outside header so backdrop-filter doesn't create a containing block */}
      <div
        ref={overlayRef}
        className={`fixed inset-0 scrim z-[var(--z-drawer)] transition-opacity duration-[var(--dur-panel)] ease-[var(--ease-lux)] ${menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none hidden'}`}
        onClick={closeMenu}
        aria-hidden="true"
      />

      {/* Mobile drawer — outside header so it's positioned relative to viewport, not the backdrop-filter header */}
      <div
        ref={drawerRef}
        id="mobile-drawer"
        className={`fixed top-0 start-0 w-[min(320px,88vw)] h-dvh bg-bg z-[var(--z-drawer)] flex flex-col shadow-[-6px_0_32px_color-mix(in_srgb,var(--color-ink)_12%,transparent)] transition-[transform,visibility] duration-[var(--dur-panel)] ease-[var(--ease-lux)] ${menuOpen ? 'translate-x-0 visible' : 'translate-x-full invisible [transition-delay:0ms,var(--dur-panel)]'}`}
        role="dialog"
        aria-label="منوی ناوبری"
        aria-modal="true"
      >
        <div
          className="flex items-center justify-between px-6 pt-[22px] pb-[18px] border-b border-rule"
          dir="ltr"
        >
          <a
            href="/"
            className="flex items-center gap-2"
            onClick={closeMenu}
            aria-label="Luxera لوکسرا، صفحه‌ی اصلی"
          >
            <LogoMark className="h-8 w-auto text-gold" />
            <Wordmark tracking={0.14} className="text-2xl text-ink" />
          </a>
          <button
            className="flex items-center justify-center w-11 h-11 -me-2 rounded-full text-ink-2 transition-colors duration-[var(--dur-fast)] hover:bg-bg-2 hover:text-ink"
            onClick={closeMenu}
            aria-label="بستن منو"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <nav className="flex-1 flex flex-col overflow-y-auto" aria-label="منوی کشویی">
          {/* Search and account first: the two things people open a menu for. */}
          <div className="grid grid-cols-2 gap-2 px-6 py-4 border-b border-rule">
            <button
              type="button"
              className="flex items-center justify-center gap-2 min-h-12 rounded-full bg-bg-2 border border-rule text-[14px] text-ink"
              onClick={() => {
                closeMenu()
                openSearch()
              }}
            >
              <Icon name="search" size={16} />
              جست‌وجو
            </button>
            <button
              type="button"
              className="flex items-center justify-center gap-2 min-h-12 rounded-full bg-bg-2 border border-rule text-[14px] text-ink"
              onClick={() => {
                closeMenu()
                handleAccountClick()
              }}
            >
              <Icon name="user" size={16} />
              {hydrated && isLoggedIn ? 'حساب من' : 'ورود'}
            </button>
          </div>

          {MENU_GROUPS.map((group) => (
            <Fragment key={group.label}>
              <span className="label-fa px-6 pt-5 pb-2">{group.label}</span>
              {group.links.map((link) => (
                <NavLinkItem
                  key={link.to}
                  {...link}
                  onClick={closeMenu}
                  mobile
                  active={isActive(activePath, link.to)}
                />
              ))}
            </Fragment>
          ))}
        </nav>

        {supportPhone ? (
          <a
            href={`tel:${toLatinDigits(supportPhone).replace(/[^\d+]/g, '')}`}
            className="flex items-center gap-2 px-6 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] min-h-12 border-t border-rule text-[13px] text-ink-2 hover:text-plum"
            onClick={closeMenu}
          >
            <Icon name="phone" size={15} />
            <span>پشتیبانی: </span>
            <span dir="ltr">{toFa(supportPhone)}</span>
          </a>
        ) : null}
      </div>
    </>
  )
}

export default Header
