import { useEffect, useRef, useState, type FC, type ReactNode } from 'react'
import { CircleCheck, CircleX, CircleAlert, CircleHelp, Loader } from 'lucide-react'
import { usePageMeta } from '../hooks/usePageMeta'
import { useAuthStore } from '../store/authStore'
import { useUIStore } from '../store/uiStore'
import { useSettingsStore } from '../store/settingsStore'
import { HttpError } from '../api/client'
import { getOrder, type ApiOrder } from '../api/order'
import {
  getPayment,
  getPaymentProviders,
  initiatePayment,
  paymentErrorMessage,
  ALREADY_PAID_MESSAGE,
  type ApiPayment,
} from '../api/payment'
import { reconcilePendingPayment } from '../utils/pendingPayment'
import { CLAIMS } from '../data/claims'
import { ALL_PAYMENT_OPTS } from '../data/checkout'
import { formatToman, toFa, toLocalPhone } from '../utils/format'
import { BTN_CLS, BTN_GHOST_CLS } from '../components/ui/Button'
import Icon from '../components/icons/Icon'
import VpnPayAlert from '../components/shared/VpnPayAlert'

/** `checking`: waiting for the server; `signin`: signed out, so the result can't be read.
 *  The gateway's `status` query parameter is never trusted on its own. */
type ViewStatus = 'paid' | 'pending' | 'failed' | 'canceled' | 'unknown' | 'checking' | 'signin'

/** Fast polls right after the return from the bank, then slower ones: ~3 minutes in all,
 *  enough for the payment service's reconciler to settle a slow verification. */
const FAST_POLLS = 10
const MAX_POLLS = 25
const pollDelay = (attempt: number) => (attempt < FAST_POLLS ? 3000 : 10_000)

const GATEWAY_NAMES: Record<string, string> = Object.fromEntries(
  ALL_PAYMENT_OPTS.map((o) => [o.id, o.name]),
)

const REFUND_NOTE =
  'اگر مبلغی از حساب شما کسر شده و پرداخت تأیید نشده باشد، طبق مقررات بانکی حداکثر تا ۷۲ ساعت به همان کارت بازمی‌گردد.'

const dateFmt = new Intl.DateTimeFormat('fa-IR', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Asia/Tehran',
})

function failureText(reason?: string): string {
  switch (reason) {
    case 'expired':
      return 'مهلت پرداخت به پایان رسید و تراکنش بسته شد.'
    case 'zarinpal:-50':
      return 'مبلغ پرداخت‌شده با مبلغ سفارش یکسان نبود و تراکنش تأیید نشد.'
    case 'zarinpal:REVERSED':
      return 'این تراکنش برگشت خورده است.'
    case 'zarinpal:-51':
      return 'بانک این پرداخت را تأیید نکرد.'
    default:
      return 'تراکنش از سوی بانک تأیید نشد.'
  }
}

interface Tone {
  emblem: string
  bar: string
  icon: ReactNode
}

const TONES: Record<ViewStatus, Tone> = {
  paid: {
    emblem: 'bg-ok/12 text-ok',
    bar: 'bg-ok',
    icon: <CircleCheck size={34} strokeWidth={1.6} />,
  },
  pending: {
    emblem: 'bg-copper/12 text-copper-dark animate-pulse-ring',
    bar: 'bg-copper',
    icon: <Loader size={32} strokeWidth={1.6} className="animate-[spin_2.4s_linear_infinite]" />,
  },
  canceled: {
    emblem: 'bg-copper/12 text-copper-dark',
    bar: 'bg-copper',
    icon: <CircleAlert size={34} strokeWidth={1.6} />,
  },
  failed: {
    emblem: 'bg-sale/10 text-sale',
    bar: 'bg-sale',
    icon: <CircleX size={34} strokeWidth={1.6} />,
  },
  unknown: {
    emblem: 'bg-bg-2 text-ink-2',
    bar: 'bg-rule',
    icon: <CircleHelp size={34} strokeWidth={1.6} />,
  },
  checking: {
    emblem: 'bg-bg-2 text-ink-2',
    bar: 'bg-rule',
    icon: <Loader size={32} strokeWidth={1.6} className="animate-[spin_2.4s_linear_infinite]" />,
  },
  signin: {
    emblem: 'bg-bg-2 text-ink-2',
    bar: 'bg-rule',
    icon: <Icon name="user" size={30} strokeWidth={1.6} />,
  },
}

function readQuery() {
  const q = new URLSearchParams(window.location.search)
  return {
    id: q.get('id'),
    ref: q.get('ref') ?? '',
  }
}

const ReceiptRow: FC<{ label: string; children: ReactNode }> = ({ label, children }) => (
  <div className="flex items-center justify-between gap-4 py-3.5 border-b border-dashed border-rule last:border-b-0">
    <dt className="text-[13px] text-muted shrink-0">{label}</dt>
    <dd className="m-0 text-[14.5px] text-ink text-left min-w-0">{children}</dd>
  </div>
)

const NEXT_STEPS = [
  { title: 'پرداخت تأیید شد', sub: 'سفارش در صف آماده‌سازی است' },
  { title: 'آماده‌سازی', sub: 'سفارش بررسی و بسته‌بندی می‌شود' },
  { title: 'ارسال', sub: CLAIMS.tracking },
]

const PaymentResultPage: FC = () => {
  const [query] = useState(readQuery)
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  const openLogin = useUIStore((s) => s.openLogin)
  const supportPhone = useSettingsStore((s) => s.support_phone)

  const [payment, setPayment] = useState<ApiPayment | null>(null)
  const [order, setOrder] = useState<ApiOrder | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const [pollExhausted, setPollExhausted] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [retrying, setRetrying] = useState(false)
  const [retryError, setRetryError] = useState('')
  const [orderClosed, setOrderClosed] = useState(false)
  const [copied, setCopied] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)
  // Set once any answer has arrived: a later failed poll then retries instead of stalling.
  const havePayment = useRef(false)
  // Gateways a retry may use; the one that just failed is the default.
  const [retryOptions, setRetryOptions] = useState<typeof ALL_PAYMENT_OPTS>([])
  const [retryProvider, setRetryProvider] = useState('')

  const canLoad = isLoggedIn && Boolean(query.id)
  const loading = canLoad && !payment && !notFound && !loadFailed
  // Only the server's answer decides the verdict; until it arrives the page stays neutral.
  const status: ViewStatus = notFound
    ? 'unknown'
    : payment
      ? payment.status
      : !query.id
        ? 'unknown'
        : !isLoggedIn
          ? 'signin'
          : loadFailed
            ? 'unknown'
            : 'checking'
  // The gateway's reference is kept for support while signed out; never shown as a receipt
  // before the payment is confirmed.
  const refId = payment?.ref_id || (status === 'signin' ? query.ref : '')

  useEffect(() => {
    if (!isLoggedIn || !query.id) return
    const id = query.id
    let cancelled = false
    let timer: number | undefined
    let attempt = 0
    const load = async () => {
      try {
        const p = await getPayment(id)
        if (cancelled) return
        havePayment.current = true
        setPayment(p)
        setLoadFailed(false)
        if (p.status !== 'pending') return
        next()
      } catch (err) {
        if (cancelled) return
        // A poll that fails after the payment was read keeps polling (slower), so the page
        // never sits on «خودکار به‌روز می‌شود» with nothing left to update it.
        if (havePayment.current) next()
        else if (err instanceof HttpError && err.status === 404) setNotFound(true)
        else setLoadFailed(true)
      }
    }
    const next = () => {
      attempt += 1
      if (attempt >= MAX_POLLS) setPollExhausted(true)
      else timer = window.setTimeout(load, pollDelay(attempt))
    }
    void load()
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [isLoggedIn, query.id, reloadKey])

  const orderId = payment?.order_id
  useEffect(() => {
    if (!orderId) return
    let cancelled = false
    getOrder(orderId)
      .then((o) => {
        if (!cancelled) setOrder(o)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [orderId])

  // The bought lines leave the cart once the order reads as paid.
  useEffect(() => {
    if (status === 'paid' && isLoggedIn) void reconcilePendingPayment({ fresh: true })
  }, [status, isLoggedIn])

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  const retryable = payment?.status === 'failed' || payment?.status === 'canceled'
  const failedProvider = payment?.provider
  useEffect(() => {
    if (!retryable || !failedProvider) return
    let cancelled = false
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRetryProvider(failedProvider)
    getPaymentProviders()
      .then((providers) => {
        if (cancelled) return
        const ids = new Set(providers.map((p) => p.id))
        const options = ALL_PAYMENT_OPTS.filter((o) => ids.has(o.id))
        setRetryOptions(options)
        // The gateway that failed may no longer be offered: default to one that is.
        if (options.length > 0 && !ids.has(failedProvider)) setRetryProvider(options[0].id)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [retryable, failedProvider])

  const copyRef = () => {
    navigator.clipboard
      ?.writeText(refId)
      .then(() => {
        setCopied(true)
        window.setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => {})
  }

  const recheck = () => {
    setPollExhausted(false)
    setLoadFailed(false)
    setReloadKey((k) => k + 1)
  }

  const retry = async () => {
    if (!isLoggedIn) {
      openLogin('برای پرداخت دوباره وارد شوید.')
      return
    }
    if (!payment) return
    setRetrying(true)
    setRetryError('')
    try {
      const provider = retryOptions.some((o) => o.id === retryProvider)
        ? retryProvider
        : payment.provider
      const res = await initiatePayment({ order_id: payment.order_id, provider })
      window.location.href = res.redirect_url
    } catch (err) {
      setRetrying(false)
      if (err instanceof HttpError && err.status === 409 && err.message === ALREADY_PAID_MESSAGE) {
        recheck()
        return
      }
      if (err instanceof HttpError && err.status === 409) setOrderClosed(true)
      setRetryError(paymentErrorMessage(err))
    }
  }

  const copyText: Record<ViewStatus, { title: string; sub: string }> = {
    paid: {
      title: 'پرداخت با موفقیت انجام شد',
      sub: 'سپاس از خریدتان. سفارش شما ثبت شد و به‌زودی آماده‌ی ارسال می‌شود.',
    },
    pending: pollExhausted
      ? {
          title: 'تأیید پرداخت کمی بیشتر طول می‌کشد',
          sub: 'هنوز پاسخ نهایی بانک را دریافت نکرده‌ایم. تا چند دقیقه دیگر می‌توانید نتیجه را در بخش سفارش‌ها ببینید. لطفاً دوباره پرداخت نکنید.',
        }
      : {
          title: 'در حال تأیید پرداخت…',
          sub: 'منتظر تأیید بانک هستیم. این صفحه خودکار به‌روز می‌شود. لطفاً آن را نبندید و دوباره پرداخت نکنید.',
        },
    canceled: {
      title: payment?.failure_reason === 'expired' ? 'مهلت پرداخت تمام شد' : 'پرداخت لغو شد',
      sub:
        payment?.failure_reason === 'expired'
          ? `${failureText('expired')} سفارش و سبد خرید شما تغییری نکرده است.`
          : 'پرداختی انجام نشد. سفارش و سبد خرید شما تغییری نکرده است و می‌توانید دوباره پرداخت کنید.',
    },
    failed: {
      title: 'پرداخت ناموفق بود',
      sub: `${failureText(payment?.failure_reason)} سفارش و سبد خرید شما تغییری نکرده است.`,
    },
    unknown: loadFailed
      ? {
          title: 'وضعیت پرداخت بررسی نشد',
          sub: 'ارتباط با سرور برقرار نشد. دوباره بررسی کنید یا وضعیت سفارش را در حساب کاربری ببینید؛ لطفاً دوباره پرداخت نکنید.',
        }
      : {
          title: 'این پرداخت پیدا نشد',
          sub: 'اطلاعات دریافتی از درگاه کامل نیست. وضعیت سفارش را در حساب کاربری بررسی کنید.',
        },
    checking: {
      title: 'در حال بررسی…',
      sub: 'در حال بررسی نتیجه پرداخت با بانک هستیم. لطفاً این صفحه را نبندید و دوباره پرداخت نکنید.',
    },
    signin: {
      title: 'برای دیدن نتیجه‌ی پرداخت وارد شوید',
      sub: 'نتیجه‌ی پرداخت فقط در حساب خودتان نمایش داده می‌شود. با همان شماره‌ای که سفارش داده‌اید وارد شوید؛ لطفاً تا مشخص شدن نتیجه دوباره پرداخت نکنید.',
    },
  }

  const { title, sub } = copyText[status]
  const tone = TONES[status]
  usePageMeta({ title, noIndex: true })

  const gatewayName = payment ? (GATEWAY_NAMES[payment.provider] ?? payment.provider) : ''
  const orderLabel = order?.order_number ? `#${toFa(order.order_number)}` : null
  const settledAt = payment?.verified_at ?? (status !== 'pending' ? payment?.updated_at : undefined)
  const canRetry = (status === 'failed' || status === 'canceled') && !orderClosed
  const supportHref = supportPhone ? `tel:0${toLocalPhone(supportPhone)}` : '/contact'

  return (
    <div className="max-w-[640px] mx-auto px-[var(--pad)] pt-10 pb-24 max-sm:pt-6">
      <article className="relative bg-surface border border-rule rounded-lg overflow-hidden animate-rise">
        <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 ${tone.bar}`} />

        <header className="px-8 pt-10 pb-8 text-center flex flex-col items-center gap-4 max-sm:px-5 max-sm:pt-8">
          <span
            aria-hidden="true"
            className={`w-[76px] h-[76px] rounded-full grid place-items-center ${tone.emblem}`}
          >
            {tone.icon}
          </span>
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="flex flex-col gap-2.5"
          >
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-heading text-[clamp(22px,3.2vw,28px)] font-bold leading-[1.35] m-0 text-ink [text-wrap:balance] outline-none"
            >
              {title}
            </h1>
            <p className="m-0 text-[14.5px] leading-[1.9] text-ink-2 max-w-[46ch] mx-auto [text-wrap:pretty]">
              {sub}
            </p>
          </div>
        </header>

        {/* Ticket perforation between the verdict and the receipt. */}
        <div aria-hidden="true" className="relative h-0 border-t border-dashed border-rule mx-6">
          <span className="absolute -right-[34px] -top-[10px] w-5 h-5 rounded-full bg-bg border border-rule" />
          <span className="absolute -left-[34px] -top-[10px] w-5 h-5 rounded-full bg-bg border border-rule" />
        </div>

        <div className="px-8 py-6 max-sm:px-5">
          {loading ? (
            <div
              className="flex flex-col gap-3 animate-pulse"
              role="status"
              aria-label="در حال بارگذاری جزئیات پرداخت"
            >
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex justify-between gap-4 py-2">
                  <span className="h-4 w-20 rounded-xs bg-plate" />
                  <span className="h-4 w-32 rounded-xs bg-plate" />
                </div>
              ))}
            </div>
          ) : (
            <dl className="m-0">
              {refId && (
                <ReceiptRow label="کد پیگیری">
                  <span className="inline-flex items-center gap-2">
                    <span className="font-heading text-[17px] font-semibold tracking-[0.04em] [font-feature-settings:'tnum']">
                      {toFa(refId)}
                    </span>
                    <button
                      type="button"
                      onClick={copyRef}
                      className="inline-flex items-center gap-1 min-h-11 px-3.5 rounded-full text-[12px] text-ink-2 bg-bg-2 border border-rule cursor-pointer transition-colors duration-[var(--dur-fast)] hover:text-ink hover:border-ink"
                      aria-label="کپی کد پیگیری"
                    >
                      <Icon name={copied ? 'check' : 'copy'} size={13} />
                      {copied ? 'کپی شد' : 'کپی'}
                    </button>
                  </span>
                </ReceiptRow>
              )}
              {orderLabel && <ReceiptRow label="شماره سفارش">{orderLabel}</ReceiptRow>}
              {payment && (
                <ReceiptRow label="مبلغ">
                  <span className="font-heading font-semibold [font-feature-settings:'tnum']">
                    {formatToman(Number(payment.amount))}
                  </span>
                </ReceiptRow>
              )}
              {payment?.card_pan && (
                <ReceiptRow label="کارت">
                  <span dir="ltr" className="font-mono tracking-[0.06em] text-[13.5px]">
                    {payment.card_pan}
                  </span>
                </ReceiptRow>
              )}
              {gatewayName && <ReceiptRow label="درگاه">{gatewayName}</ReceiptRow>}
              {settledAt && (
                <ReceiptRow label="زمان">{dateFmt.format(new Date(settledAt))}</ReceiptRow>
              )}
            </dl>
          )}
          {/* Outside the <dl>: a <dl> may only contain dt/dd groups (WCAG 1.3.1). */}
          {!loading && !payment && !refId && (
            <p className="m-0 py-2 text-[13.5px] text-muted leading-[1.8] text-center">
              {isLoggedIn
                ? loadFailed
                  ? 'جزئیات پرداخت بارگذاری نشد.'
                  : 'جزئیاتی برای نمایش وجود ندارد.'
                : 'برای دیدن جزئیات پرداخت و سفارش، وارد حساب خود شوید.'}
            </p>
          )}
          <span className="sr-only" role="status">
            {copied ? 'کد پیگیری کپی شد' : ''}
          </span>
        </div>

        {status === 'paid' && (
          <ol className="m-0 mx-8 mb-6 p-0 list-none grid grid-cols-3 gap-2 rounded-[var(--radius)] bg-bg-2/60 px-4 py-4 max-sm:mx-5 max-sm:grid-cols-1 max-sm:gap-3">
            {NEXT_STEPS.map((step, i) => (
              <li key={step.title} className="flex items-start gap-2.5 min-w-0">
                <span
                  aria-hidden="true"
                  className={`w-6 h-6 rounded-full grid place-items-center text-[12px] font-semibold shrink-0 ${
                    i === 0 ? 'bg-ok text-bg' : 'bg-surface border border-rule text-ink-2'
                  }`}
                >
                  {i === 0 ? <Icon name="check" size={13} strokeWidth={2.4} /> : toFa(i + 1)}
                </span>
                <span className="flex flex-col gap-0.5 min-w-0">
                  <strong className="font-heading text-[13.5px] font-semibold text-ink">
                    {step.title}
                  </strong>
                  <span className="text-[12px] text-muted leading-[1.6]">{step.sub}</span>
                </span>
              </li>
            ))}
          </ol>
        )}

        {canRetry && <VpnPayAlert context="retry" className="mx-8 mb-4 max-sm:mx-5" />}

        {canRetry && isLoggedIn && retryOptions.length > 1 && (
          <fieldset className="mx-8 mb-4 p-0 border-0 max-sm:mx-5">
            <legend className="mb-2 p-0 text-[13px] text-muted">درگاه پرداخت</legend>
            <div className="flex flex-wrap gap-2">
              {retryOptions.map((o) => (
                <label
                  key={o.id}
                  className={`inline-flex items-center gap-2 min-h-11 px-4 rounded-full border text-[13.5px] cursor-pointer transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink ${
                    retryProvider === o.id
                      ? 'border-ink bg-ink text-bg'
                      : 'border-rule bg-surface text-ink-2 hover:border-ink'
                  }`}
                >
                  <input
                    type="radio"
                    name="retry-gateway"
                    className="sr-only"
                    value={o.id}
                    checked={retryProvider === o.id}
                    onChange={() => setRetryProvider(o.id)}
                  />
                  {o.name}
                  {o.id === payment?.provider && (
                    <span className="text-[12px] opacity-75">(پرداخت قبلی)</span>
                  )}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {retryError && (
          <p
            className="m-0 mx-8 mb-4 text-[13.5px] leading-[1.8] text-sale max-sm:mx-5"
            role="alert"
          >
            {retryError}
          </p>
        )}

        <footer className="flex flex-wrap gap-3 px-8 pb-8 max-sm:px-5 max-sm:flex-col">
          {status === 'paid' && (
            <>
              <a href="/account#orders" className={`${BTN_CLS} justify-center flex-1`}>
                پیگیری سفارش
                <Icon name="arrow-left" size={16} />
              </a>
              <a href="/" className={`${BTN_GHOST_CLS} justify-center flex-1`}>
                ادامه‌ی خرید
              </a>
            </>
          )}

          {canRetry && (
            <>
              <button
                type="button"
                onClick={retry}
                disabled={retrying || (isLoggedIn && !payment)}
                aria-busy={retrying || undefined}
                className={`${BTN_CLS} justify-center flex-1`}
              >
                <Icon name="refresh" size={16} />
                {retrying
                  ? 'در حال انتقال به درگاه…'
                  : isLoggedIn
                    ? 'پرداخت دوباره'
                    : 'ورود و پرداخت دوباره'}
              </button>
              <a href="/checkout" className={`${BTN_GHOST_CLS} justify-center flex-1`}>
                بازگشت به تکمیل سفارش
              </a>
            </>
          )}

          {(status === 'failed' || status === 'canceled') && orderClosed && (
            <a href="/checkout" className={`${BTN_CLS} justify-center flex-1`}>
              ثبت دوباره‌ی سفارش
            </a>
          )}

          {status === 'pending' && (
            <>
              {pollExhausted && (
                <button
                  type="button"
                  onClick={recheck}
                  className={`${BTN_CLS} justify-center flex-1`}
                >
                  <Icon name="refresh" size={16} />
                  بررسی دوباره
                </button>
              )}
              <a
                href="/account#orders"
                className={`${pollExhausted ? BTN_GHOST_CLS : BTN_CLS} justify-center flex-1`}
              >
                سفارش‌های من
              </a>
            </>
          )}

          {status === 'signin' && (
            <button
              type="button"
              onClick={() => openLogin('برای دیدن نتیجه‌ی پرداخت وارد شوید.')}
              className={`${BTN_CLS} justify-center flex-1`}
            >
              ورود و مشاهده‌ی نتیجه
            </button>
          )}

          {status === 'unknown' && loadFailed && (
            <button type="button" onClick={recheck} className={`${BTN_CLS} justify-center flex-1`}>
              <Icon name="refresh" size={16} />
              بررسی دوباره
            </button>
          )}

          {status === 'unknown' && !loadFailed && (
            <>
              <a href="/account#orders" className={`${BTN_CLS} justify-center flex-1`}>
                سفارش‌های من
              </a>
              <a href={supportHref} className={`${BTN_GHOST_CLS} justify-center flex-1`}>
                تماس با پشتیبانی
              </a>
            </>
          )}
        </footer>
      </article>

      {status !== 'paid' && status !== 'checking' && (
        <p className="mt-5 mb-0 flex items-start gap-2.5 px-1 text-[13px] leading-[1.9] text-muted">
          <Icon name="info" size={15} className="shrink-0 mt-[5px] text-ink-2" />
          <span>
            {REFUND_NOTE}{' '}
            <a href={supportHref} className="text-ink underline underline-offset-4 hover:text-plum">
              پشتیبانی
            </a>{' '}
            همراه شماست.
          </span>
        </p>
      )}

      {status === 'paid' && refId && (
        <p className="mt-5 mb-0 flex items-start gap-2.5 px-1 text-[13px] leading-[1.9] text-muted">
          <Icon name="shield" size={15} className="shrink-0 mt-[5px] text-ok" />
          کد پیگیری را برای پیگیری‌های بانکی نگه دارید. رسید سفارش در حساب کاربری شما هم در دسترس
          است.
        </p>
      )}
    </div>
  )
}

export default PaymentResultPage
