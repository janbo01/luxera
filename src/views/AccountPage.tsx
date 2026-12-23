import { usePageMeta } from '../hooks/usePageMeta'
import { type FC, lazy, Suspense, useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useAuthStore } from '../store/authStore'
import { useWishlistStore } from '../store/wishlistStore'
import { useUIStore } from '../store/uiStore'
import { BTN_CLS } from '../components/ui/Button'
import { toFa } from '../utils/format'
import { scrollBehavior } from '../utils/motion'
import { useScrollActiveIntoRow } from '../hooks/useScrollActiveIntoRow'
import { User, MapPin, Heart, Truck } from 'lucide-react'
import {
  type OrdersLoadState,
  type Tab,
  AVA_MD,
  IcoBag,
  IcoGrid,
  IcoHeart,
  IcoLock,
  IcoLogout,
  IcoPin,
  IcoUser,
  firstLetter,
} from '../components/account/shared'

// Each tab loads on demand, so the account page opens without downloading all six panes.
const OverviewPane = lazy(() => import('../components/account/OverviewPane'))
const ProfilePane = lazy(() => import('../components/account/ProfilePane'))
const OrdersPane = lazy(() => import('../components/account/OrdersPane'))
const AddressesPane = lazy(() => import('../components/account/AddressesPane'))
const WishlistPane = lazy(() => import('../components/account/WishlistPane'))
const SecurityPane = lazy(() => import('../components/account/SecurityPane'))

const PaneFallback = () => (
  <div
    className="animate-pulse flex flex-col gap-[18px]"
    aria-busy="true"
    role="status"
    aria-label="در حال بارگذاری"
  >
    <div className="h-40 bg-plate rounded-[var(--radius)]" />
    <div className="h-64 bg-plate rounded-[var(--radius)]" />
  </div>
)

const TAB_IDS: readonly Tab[] = [
  'overview',
  'profile',
  'orders',
  'addresses',
  'wishlist',
  'security',
]

/** The tab lives in the URL hash (/account#orders) so it can be linked to and the back button works. */
function readTabFromHash(): Tab {
  if (typeof window === 'undefined') return 'overview'
  const h = window.location.hash.slice(1) as Tab
  return TAB_IDS.includes(h) ? h : 'overview'
}

const NAV_ITEMS = [
  { id: 'overview', icon: <IcoGrid />, label: 'پیشخوان', countKey: null },
  { id: 'profile', icon: <IcoUser />, label: 'پروفایل', countKey: null },
  { id: 'orders', icon: <IcoBag />, label: 'سفارش‌ها', countKey: 'orders' },
  { id: 'addresses', icon: <IcoPin />, label: 'آدرس‌ها', countKey: 'addresses' },
  { id: 'wishlist', icon: <IcoHeart />, label: 'علاقه‌مندی‌ها', countKey: 'wishlist' },
  { id: 'security', icon: <IcoLock />, label: 'ورود و دستگاه‌ها', countKey: null },
] as const

const AccountPage: FC = () => {
  usePageMeta({ title: 'ورود به حساب کاربری و پیگیری سفارش', noIndex: true })
  const [tab, setTabState] = useState<Tab>(readTabFromHash)
  const setTab = useCallback((t: Tab) => {
    window.location.hash = t === 'overview' ? '' : t
    setTabState(t)
  }, [])
  // An order to open expanded when the Orders tab is reached from the overview.
  const [focusOrder, setFocusOrder] = useState<string | null>(null)
  const openOrder = useCallback(
    (id: string) => {
      setFocusOrder(id)
      setTab('orders')
    },
    [setTab],
  )
  // Switching section happens in place, so without this the new pane opens wherever the old
  // one was scrolled to (often its bottom). An order opened from the overview scrolls itself.
  const firstTab = useRef(true)
  useEffect(() => {
    if (firstTab.current) {
      firstTab.current = false
      return
    }
    if (focusOrder) return
    window.scrollTo({ top: 0, behavior: scrollBehavior() })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a tab change should scroll
  }, [tab])
  useEffect(() => {
    const onHash = () => setTabState(readTabFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const profile = useAuthStore((s) => s.profile)
  const logout = useAuthStore((s) => s.logout)
  const orders = useAuthStore((s) => s.orders)
  const addresses = useAuthStore((s) => s.addresses)
  const fetchOrders = useAuthStore((s) => s.fetchOrders)
  const fetchAddresses = useAuthStore((s) => s.fetchAddresses)
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)

  const firstName = profile?.name?.trim().split(/\s+/)[0]
  const createdAt = profile?.createdAt
  const memberSince = useMemo(() => {
    if (!createdAt) return null
    return new Date(createdAt).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long' })
  }, [createdAt])

  const [ordersState, setOrdersState] = useState<OrdersLoadState>('loading')
  const loadOrders = useCallback(
    () =>
      fetchOrders()
        .then(() => setOrdersState('ready'))
        .catch(() => setOrdersState('error')),
    [fetchOrders],
  )
  const retryOrders = () => {
    setOrdersState('loading')
    void loadOrders()
  }
  useEffect(() => {
    if (!isLoggedIn) return
    void loadOrders()
    fetchAddresses().catch(() => {})
  }, [isLoggedIn, loadOrders, fetchAddresses])
  const wishCount = useWishlistStore((s) => s.items.length)

  const counts = useMemo<Record<string, number>>(
    () => ({ orders: orders.length, addresses: addresses.length, wishlist: wishCount }),
    [orders.length, addresses.length, wishCount],
  )

  const navRef = useScrollActiveIntoRow<HTMLElement>(`${tab}-${isLoggedIn}`)

  // Signed-out visitors get a clear sign-in screen rather than an empty dashboard
  // full of "…" placeholders behind a modal.
  if (!isLoggedIn) return <GuestAccount />

  return (
    <div className="min-h-[60vh] animate-rise">
      {/* Intro band */}
      <section className="pt-8 pb-6 md:pt-10 md:pb-8">
        <div className="max-w-[1480px] mx-auto px-[clamp(20px,4vw,56px)] flex items-center gap-4 md:gap-5">
          <div className={AVA_MD}>
            {profile?.avatarUrl ? (
              <img
                width={96}
                height={96}
                src={profile.avatarUrl}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              firstLetter(profile?.name)
            )}
          </div>
          <div className="min-w-0">
            <h1 className="t-h1 m-0 text-ink">
              خوش آمدید
              {firstName && (
                <>
                  ، <span className="text-copper-dark">{firstName}</span>
                </>
              )}
            </h1>
            <p className="m-0 mt-1 text-[13.5px] text-muted flex items-center gap-2 flex-wrap [font-variant-numeric:tabular-nums]">
              {memberSince && (
                <>
                  <span>عضو از {memberSince}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              {(ordersState === 'ready' || orders.length > 0) && (
                <span>{toFa(orders.length)} سفارش</span>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Dashboard */}
      <section className="pb-20">
        <div className="max-w-[1480px] mx-auto px-[clamp(20px,4vw,56px)]">
          <div className="grid grid-cols-[260px_1fr] gap-6 items-start max-[1100px]:grid-cols-1">
            {/* Sidebar */}
            <aside className="sticky top-24 bg-surface rounded-[var(--radius)] border border-rule overflow-hidden max-[1100px]:static max-[1100px]:-mx-[clamp(20px,4vw,56px)] max-[1100px]:rounded-none max-[1100px]:border-x-0">
              <nav
                ref={navRef}
                aria-label="بخش‌های حساب"
                className="p-2 max-[1100px]:flex max-[1100px]:gap-1 max-[1100px]:overflow-x-auto max-[1100px]:[scrollbar-width:none] max-[1100px]:px-[clamp(12px,4vw,48px)]"
              >
                {NAV_ITEMS.map(({ id, icon, label, countKey }) => (
                  <button
                    key={id}
                    aria-current={tab === id ? 'page' : undefined}
                    className={`flex items-center gap-3 px-[13px] py-[11px] rounded-sm text-sm transition-[background,color] cursor-pointer w-full text-start font-body max-[1100px]:w-auto max-[1100px]:flex-none max-[1100px]:whitespace-nowrap max-[1100px]:py-2 max-[1100px]:gap-2 ${
                      tab === id
                        ? 'bg-bg-2 text-ink font-medium'
                        : 'text-ink-2 hover:bg-bg-2/60 hover:text-ink'
                    }`}
                    onClick={() => {
                      setFocusOrder(null)
                      setTab(id as Tab)
                    }}
                  >
                    <span
                      className={`grid place-items-center shrink-0 [&_svg]:w-4 [&_svg]:h-4 ${
                        tab === id ? 'text-plum' : 'text-muted'
                      }`}
                    >
                      {icon}
                    </span>
                    <span className="flex-1">{label}</span>
                    {countKey && counts[countKey] > 0 && (
                      <span className="text-[13px] text-muted [font-variant-numeric:tabular-nums]">
                        {toFa(counts[countKey])}
                      </span>
                    )}
                  </button>
                ))}
                <hr className="h-px bg-rule border-0 my-2 max-[1100px]:hidden" />
                {/* Phones: the strip scrolls sideways and a mis-tap here would sign out at once,
                    so sign-out lives only in «ورود و دستگاه‌ها» there. */}
                <button
                  className="max-[1100px]:hidden flex items-center gap-3 px-[13px] py-[11px] rounded-sm text-sm text-sale transition-[background,color] cursor-pointer w-full text-start font-body max-[1100px]:w-auto max-[1100px]:flex-none max-[1100px]:whitespace-nowrap max-[1100px]:py-2 max-[1100px]:gap-2 hover:bg-bg-2"
                  onClick={() => logout()}
                >
                  <span className="grid place-items-center text-sale shrink-0 [&_svg]:w-4 [&_svg]:h-4">
                    <IcoLogout />
                  </span>
                  <span className="flex-1">خروج از حساب</span>
                </button>
              </nav>
            </aside>

            {/* Panes */}
            <div>
              <Suspense fallback={<PaneFallback />}>
                {tab === 'overview' && (
                  <OverviewPane
                    setTab={setTab}
                    openOrder={openOrder}
                    ordersState={ordersState}
                    onRetryOrders={retryOrders}
                  />
                )}
                {tab === 'profile' && <ProfilePane />}
                {tab === 'orders' && (
                  <OrdersPane state={ordersState} onRetry={retryOrders} focusOrderId={focusOrder} />
                )}
                {tab === 'addresses' && <AddressesPane />}
                {tab === 'wishlist' && <WishlistPane />}
                {tab === 'security' && <SecurityPane />}
              </Suspense>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

const GUEST_PERKS = [
  { icon: Truck, text: 'پیگیری لحظه‌ای سفارش‌ها' },
  { icon: Heart, text: 'دسترسی به علاقه‌مندی‌ها از همه دستگاه‌ها' },
  { icon: MapPin, text: 'ثبت آدرس برای خرید سریع‌تر' },
] as const

function GuestAccount() {
  const openLogin = useUIStore((s) => s.openLogin)
  // The dialog opens on tap, not on arrival, so the page can first say what an account is for.

  return (
    <section className="max-w-[560px] mx-auto px-[clamp(20px,4vw,56px)] py-16 max-md:py-10 text-center animate-rise">
      <span className="w-16 h-16 mx-auto rounded-full bg-copper/10 text-copper-dark grid place-items-center">
        <User size={28} strokeWidth={1.5} aria-hidden="true" />
      </span>
      <h1 className="t-h1 text-ink mt-5 mb-2">ورود به حساب کاربری</h1>
      <p className="text-[15.5px] leading-[1.9] text-ink-2 m-0 mb-7">
        برای دیدن سفارش‌ها، آدرس‌ها و اطلاعات حساب، با شماره‌ی موبایل خود وارد شوید.
      </p>
      <button
        type="button"
        className={`${BTN_CLS} w-full justify-center`}
        onClick={() => openLogin()}
      >
        ورود یا ثبت‌نام
      </button>
      <ul className="list-none p-0 m-0 mt-8 mx-auto w-fit grid gap-2.5 text-start">
        {GUEST_PERKS.map(({ icon: PerkIcon, text }) => (
          <li key={text} className="flex items-center gap-2.5 text-[14px] text-ink-2 leading-[1.7]">
            <PerkIcon
              size={15}
              strokeWidth={1.7}
              className="text-copper-dark shrink-0"
              aria-hidden="true"
            />
            {text}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default AccountPage
