import { useEffect, useRef, useState, type FC } from 'react'
import Icon from '../icons/Icon'
import { useNetStore } from '../../store/netStore'
import { useCartStore } from '../../store/cartStore'
import { useUIStore } from '../../store/uiStore'
import { useSearchStore } from '../../store/searchStore'
import { usePathname } from '../../hooks/usePathname'
import { STORAGE_KEYS } from '../../utils/constants'

const SNOOZE_MS = 48 * 60 * 60 * 1000
const FIRST_SHOW_DELAY_MS = 2500
// Matches CartToast's visible time so the two never stack at the bottom of the screen.
const TOAST_MS = 3600

function snoozed(): boolean {
  try {
    return Date.now() < Number(localStorage.getItem(STORAGE_KEYS.vpnNotice) ?? 0)
  } catch {
    return false
  }
}

function snooze() {
  try {
    localStorage.setItem(STORAGE_KEYS.vpnNotice, String(Date.now() + SNOOZE_MS))
  } catch {
    // Without storage the notice simply comes back on the next visit.
  }
}

/**
 * A small, dismissible card for shoppers who browse through a VPN: Iranian bank gateways
 * usually refuse foreign IPs, and pages load slower through one. Checkout and the payment
 * result page show their own inline warning instead (see VpnPayAlert).
 */
const VpnNotice: FC = () => {
  const status = useNetStore((s) => s.status)
  const check = useNetStore((s) => s.check)
  const pathname = usePathname()
  const ownBar = pathname.startsWith('/product/') || pathname.startsWith('/category/')
  const onPayPages = pathname.startsWith('/checkout') || pathname.startsWith('/payment')
  const overlayOpen = useCartStore((s) => s.isOpen)
  const loginOpen = useUIStore((s) => s.isLoginOpen)
  const searchOpen = useSearchStore((s) => s.isOpen)

  const [ready, setReady] = useState(false)
  const [dismissed, setDismissed] = useState(snoozed)
  const [toastBusy, setToastBusy] = useState(false)
  const [result, setResult] = useState<'fixed' | 'still' | null>(null)
  const [rechecking, setRechecking] = useState(false)
  const toastTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (dismissed) return
    // Wait until the page has settled so the check never competes with first paint.
    const t = window.setTimeout(() => {
      void check().then(() => setReady(true))
    }, FIRST_SHOW_DELAY_MS)
    return () => window.clearTimeout(t)
  }, [check, dismissed])

  useEffect(
    () =>
      useCartStore.subscribe((state, prev) => {
        if (!state.lastAdded || state.lastAdded === prev.lastAdded) return
        setToastBusy(true)
        window.clearTimeout(toastTimer.current)
        toastTimer.current = window.setTimeout(() => setToastBusy(false), TOAST_MS)
      }),
    [],
  )

  useEffect(() => {
    if (result !== 'fixed') return
    const t = window.setTimeout(() => setDismissed(true), 2600)
    return () => window.clearTimeout(t)
  }, [result])

  const showing =
    ready &&
    !dismissed &&
    !onPayPages &&
    !overlayOpen &&
    !loginOpen &&
    !searchOpen &&
    !toastBusy &&
    (status === 'abroad' || result === 'fixed')

  const close = () => {
    snooze()
    setDismissed(true)
  }

  const recheck = async () => {
    setRechecking(true)
    const next = await check(true)
    setRechecking(false)
    setResult(next === 'abroad' ? 'still' : 'fixed')
  }

  return (
    <div
      className={`fixed inset-x-0 z-[var(--z-toast)] flex justify-center px-4 pointer-events-none bottom-6 ${
        ownBar
          ? 'max-[1100px]:bottom-[calc(80px+env(safe-area-inset-bottom))]'
          : 'max-[720px]:bottom-[calc(56px+env(safe-area-inset-bottom)+12px)]'
      }`}
    >
      {showing && (
        <section
          aria-labelledby="vpn-notice-title"
          className="pointer-events-auto w-full max-w-[420px] rounded-[var(--radius)] border border-rule bg-surface text-ink shadow-[var(--shadow-lift)] p-4 animate-sg-fade"
        >
          {result === 'fixed' ? (
            <p role="status" className="m-0 flex items-center gap-3 text-[14px] leading-[1.7]">
              <span className="w-9 h-9 shrink-0 rounded-full grid place-items-center bg-ok/[.12] text-ok">
                <Icon name="check" size={17} strokeWidth={2.2} />
              </span>
              ممنون! اتصال شما از ایران است و همه‌چیز آماده است.
            </p>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="w-9 h-9 shrink-0 rounded-full grid place-items-center bg-copper/[.12] text-copper"
                >
                  <Icon name="globe" size={17} strokeWidth={1.9} />
                </span>
                <div className="flex-1 min-w-0">
                  <h2
                    id="vpn-notice-title"
                    className="m-0 font-heading text-[15.5px] font-bold leading-[1.4]"
                  >
                    فیلترشکن روشن است؟
                  </h2>
                  <p className="m-0 mt-1 text-[13.5px] leading-[1.8] text-ink-2" aria-live="polite">
                    {result === 'still'
                      ? 'هنوز اتصال از خارج از ایران دیده می‌شود. اگر همین حالا خاموشش کرده‌اید، چند ثانیه صبر کنید و دوباره بررسی کنید.'
                      : 'اتصال شما از خارج از ایران دیده می‌شود. برای باز شدن سریع‌تر صفحه‌ها و پرداخت بدون خطا، لطفاً فیلترشکن (VPN) را خاموش کنید.'}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 mt-3.5 ps-12">
                <button
                  type="button"
                  onClick={recheck}
                  disabled={rechecking}
                  aria-busy={rechecking || undefined}
                  className="flex-1 min-h-11 px-4 rounded-full bg-ink text-bg text-[13.5px] font-medium transition-opacity duration-[var(--dur-fast)] disabled:opacity-60"
                >
                  {rechecking ? 'در حال بررسی…' : 'خاموش کردم، بررسی کن'}
                </button>
                <button
                  type="button"
                  onClick={close}
                  className="min-h-11 px-4 rounded-full border border-rule text-[13.5px] text-ink-2 transition-colors duration-[var(--dur-fast)] hover:bg-bg-2"
                >
                  بعداً
                </button>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  )
}

export default VpnNotice
