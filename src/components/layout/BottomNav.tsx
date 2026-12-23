import { type FC } from 'react'
import { usePathname } from '../../hooks/usePathname'
import { useNavigate } from '../../hooks/useNavigate'
import Icon from '../icons/Icon'
import CountBadge from '../shared/CountBadge'
import { toFa } from '../../utils/format'
import { useWishlistStore, selectWishlistCount } from '../../store/wishlistStore'
import { useAuthStore } from '../../store/authStore'
import { useSearchStore } from '../../store/searchStore'
import { useUIStore } from '../../store/uiStore'
import { useCartStore, selectTotalQty } from '../../store/cartStore'

const BottomNav: FC = () => {
  const pathname = usePathname()
  const navigate = useNavigate()
  const wishCount = useWishlistStore(selectWishlistCount)
  const cartCount = useCartStore(selectTotalQty)
  const openCart = useCartStore((s) => s.openCart)
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  const openSearch = useSearchStore((s) => s.open)
  const openLogin = useUIStore((s) => s.openLogin)

  // On every page but checkout, so a phone always has the same way around. Listing and product
  // pages stack their own action bar on top of this one (bottom: var(--nav-bar)).
  if (pathname === '/checkout') return null

  const homeActive = pathname === '/'
  const searchActive = pathname === '/search'
  const wishActive = pathname === '/wishlist'
  const accountActive = pathname === '/account'

  const handleAccount = () => {
    if (isLoggedIn) navigate('/account')
    else openLogin()
  }

  const tab = (active: boolean) =>
    `flex-1 flex flex-col items-center justify-center gap-[3px] font-body text-[13px] transition-colors duration-[var(--dur-fast)] text-decoration-none cursor-pointer [-webkit-tap-highlight-color:transparent] active:scale-[0.88] ${active ? 'text-plum' : 'text-muted'}`

  // The cart and wishlist tabs are named by their own text plus a hidden count, not an
  // aria-label, so voice control still matches the words on screen (WCAG 2.5.3).
  return (
    <nav
      className="vt-bottom-nav hidden max-[720px]:flex fixed bottom-0 inset-x-0 h-[calc(56px+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] bg-bg border-t border-plate z-[var(--z-nav)] shadow-[0_-2px_12px_color-mix(in_srgb,var(--color-ink)_6%,transparent)]"
      role="navigation"
      aria-label="ناوبری اصلی"
    >
      <a
        href="/"
        className={tab(homeActive)}
        aria-current={homeActive ? 'page' : undefined}
        aria-label="خانه"
      >
        <Icon name="home" size={22} />
        <span>خانه</span>
      </a>

      <button className={tab(searchActive)} onClick={openSearch} aria-label="جست‌وجو">
        <Icon name="search" size={22} />
        <span>جست‌وجو</span>
      </button>

      <button className={tab(false)} onClick={openCart}>
        <span className="relative flex items-center justify-center">
          <Icon name="bag" size={22} />
          <CountBadge count={cartCount} className="-top-[5px] -end-2" />
        </span>
        <span>سبد</span>
        <span className="sr-only">{cartCount > 0 ? `خرید، ${toFa(cartCount)} قطعه` : 'خرید'}</span>
      </button>

      <a
        href="/wishlist"
        className={tab(wishActive)}
        aria-current={wishActive ? 'page' : undefined}
      >
        <span className="relative flex items-center justify-center">
          <Icon name={wishActive ? 'heart-filled' : 'heart'} size={22} />
          <CountBadge count={wishCount} className="-top-[5px] -end-2" />
        </span>
        <span>علاقه‌مندی</span>
        {wishCount > 0 && <span className="sr-only">{`، ${toFa(wishCount)} قطعه`}</span>}
      </a>

      <button className={tab(accountActive)} onClick={handleAccount} aria-label="حساب کاربری">
        <Icon name="user" size={22} />
        <span>حساب</span>
      </button>
    </nav>
  )
}

export default BottomNav
