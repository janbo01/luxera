import { useId, useState, useRef } from 'react'
import { subscribeStockNotification, type StockNotifyOption } from '../../api/product'
import { toE164 } from '../../api/user'
import { useAuthStore } from '../../store/authStore'
import { useHydrated } from '../../hooks/useHydrated'
import { normalizePhoneInput, toFa } from '../../utils/format'
import Icon from '../icons/Icon'

const STORAGE_KEY = 'luxera-stock-alerts'

/** Products (and colour / size of them) this browser already asked about, so a
 *  return visit shows the confirmation. */
function readSubscribed(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

/** Best effort: private mode or a full quota must not turn a saved request into an error. */
function rememberSubscribed(key: string) {
  try {
    const ids = readSubscribed()
    if (!ids.includes(key))
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids, key].slice(-50)))
  } catch {
    // The server has the request; only the return-visit confirmation is lost.
  }
}

/** A bare product id for whole-product requests, so older stored entries still match. */
const subscriptionKey = (productId: string, o: StockNotifyOption) =>
  [productId, o.colorId, o.sizeId].filter(Boolean).join(':')

const PRIMARY_BTN =
  'inline-flex items-center justify-center gap-2.5 bg-ink text-bg border border-ink rounded-full font-medium cursor-pointer transition-colors duration-[var(--dur-fast)] hover:bg-plum hover:border-plum disabled:opacity-60'

interface StockNotifyFormProps {
  productId: string
  /** The colour / size selected on the product page, when it has options. */
  colorId?: string
  sizeId?: string
}

export function StockNotifyForm({ productId, colorId, sizeId }: StockNotifyFormProps) {
  const key = subscriptionKey(productId, { colorId, sizeId })
  const hydrated = useHydrated()
  // Signed-in shoppers are notified on their account number, without typing it.
  const accountPhone = useAuthStore((s) => (s.isLoggedIn ? s.profile?.phone : undefined))
  const [isOpen, setIsOpen] = useState(false)
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  // The option (key) just subscribed to, and the number it went to.
  const [done, setDone] = useState<{ key: string; phone: string } | null>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  // The form can appear several times on a page (a wishlist of sold pieces).
  const uid = useId()
  const phoneId = `${uid}-phone`
  const errorId = `${uid}-error`

  const subscribe = async (local: string) => {
    setError('')
    setSubmitting(true)
    try {
      await subscribeStockNotification(productId, toE164(local), { colorId, sizeId })
    } catch {
      setError('درخواست شما ثبت نشد. دوباره تلاش کنید.')
      setSubmitting(false)
      return
    }
    rememberSubscribed(key)
    setDone({ key, phone: local })
    setSubmitting(false)
  }

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!/^9\d{9}$/.test(phone)) {
      setError('شماره‌ی موبایل را بدون صفر اول وارد کنید؛ مثلاً ۹۱۲۳۴۵۶۷۸۹.')
      return
    }
    void subscribe(phone)
  }

  const alreadySubscribed = hydrated && readSubscribed().includes(key)
  const doneFor = done?.key === key ? done.phone : null
  if (doneFor !== null || alreadySubscribed) {
    return (
      <p
        className="flex items-center justify-center gap-2 text-center text-[14px] text-plum font-medium min-h-[56px] px-4 border border-rule rounded-full animate-rise m-0"
        role="status"
      >
        <Icon name="check" size={16} />
        {doneFor ? (
          <>
            وقتی این محصول دوباره موجود شود، به{' '}
            <bdi dir="ltr">{toFa(doneFor.startsWith('0') ? doneFor : `0${doneFor}`)}</bdi> پیامک
            می‌فرستیم.
          </>
        ) : (
          'وقتی این محصول دوباره موجود شود، برایتان پیامک می‌فرستیم.'
        )}
      </p>
    )
  }

  if (!isOpen) {
    return (
      <>
        <button
          type="button"
          className={`${PRIMARY_BTN} w-full min-h-[56px] px-5 text-[14.5px]`}
          disabled={submitting}
          onClick={() => {
            if (hydrated && accountPhone) {
              void subscribe(accountPhone)
              return
            }
            setIsOpen(true)
            setTimeout(() => phoneRef.current?.focus(), 50)
          }}
        >
          <Icon name="bell" size={16} />
          {submitting ? 'در حال ثبت…' : 'موجود شد، خبرم کن'}
        </button>
        {error && (
          <p className="mt-2 text-center text-[13px] text-sale m-0" role="alert">
            {error}
          </p>
        )}
      </>
    )
  }

  return (
    <form
      className="p-4 bg-surface border border-rule rounded-[var(--radius)] flex flex-col gap-2.5"
      onSubmit={handleSubmit}
      noValidate
    >
      <label htmlFor={phoneId} className="text-[13.5px] text-ink-2">
        برای دریافت پیامک موجودی، شماره‌ی موبایلتان را وارد کنید.
      </label>
      <div className="flex gap-2 items-stretch">
        {/* Phone numbers read left to right, so the +98 prefix sits on the left. */}
        <div
          dir="ltr"
          className="flex-1 min-w-0 min-h-12 flex items-center border border-field rounded-full bg-surface overflow-hidden focus-within:border-ink transition-colors duration-[var(--dur-fast)]"
        >
          <span className="ps-4 pe-2 text-[14px] text-muted [font-feature-settings:'tnum']">
            +۹۸
          </span>
          <input
            ref={phoneRef}
            id={phoneId}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="۹۱۲ ۳۴۵ ۶۷۸۹"
            value={toFa(phone)}
            onChange={(e) => setPhone(normalizePhoneInput(e.target.value))}
            className="flex-1 min-w-0 h-full pe-4 font-body text-[15px] text-ink bg-transparent outline-none placeholder:text-muted [font-feature-settings:'tnum']"
            aria-invalid={!!error}
            aria-describedby={error ? errorId : undefined}
          />
        </div>
        <button
          type="submit"
          className={`${PRIMARY_BTN} min-h-12 px-6 text-[14px]`}
          disabled={submitting}
        >
          {submitting ? 'در حال ثبت…' : 'ثبت درخواست'}
        </button>
      </div>
      {error && (
        <p id={errorId} className="text-[13px] text-sale m-0" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
