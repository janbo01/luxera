import { type FC, type ChangeEvent, useState, useRef, useEffect } from 'react'
import Icon from '../icons/Icon'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { useAuthStore } from '../../store/authStore'
import { useWishlistStore } from '../../store/wishlistStore'
import { useCartStore } from '../../store/cartStore'
import { setCartItem } from '../../api/order'
import { HttpError } from '../../api/client'
import { toFa, normalizePhoneInput, toLatinDigits } from '../../utils/format'

interface Props {
  onClose: () => void
  message?: string
  initialPhone?: string
  /** Request the code for initialPhone on open, so the dialog lands on the code boxes. */
  autoSend?: boolean
}

type Step = 'phone' | 'otp'

const OTP_LENGTH = 4
const RESEND_SECONDS = 45

/** The user service answers in English; shoppers read Persian. */
function authErrorMessage(err: unknown, step: Step): string {
  const status = err instanceof HttpError ? err.status : 0
  if (status === 429) return 'تعداد درخواست‌ها زیاد است. یک دقیقه دیگر دوباره تلاش کنید.'
  if (status === 400 && step === 'phone') return 'شماره موبایل باید ۱۰ رقمی باشد و با ۹ شروع شود.'
  if (status === 400 || status === 401)
    return 'کد نادرست است یا اعتبارش تمام شده است. کد را بررسی کنید یا کد جدید بگیرید.'
  if (status === 0) return 'اتصال برقرار نشد. اتصال اینترنت خود را بررسی کنید و دوباره تلاش کنید.'
  return step === 'phone'
    ? 'کد ارسال نشد. چند لحظه دیگر دوباره تلاش کنید.'
    : 'کد تأیید نشد. چند لحظه دیگر دوباره تلاش کنید.'
}

const LoginModal: FC<Props> = ({ onClose, message, initialPhone, autoSend = false }) => {
  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState(() => normalizePhoneInput(initialPhone ?? ''))
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''))
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const requestOTP = useAuthStore((s) => s.requestOTP)
  const verifyOTP = useAuthStore((s) => s.verifyOTP)
  const syncWishlist = useWishlistStore((s) => s.mergeOnSignIn)
  const localCartItems = useCartStore((s) => s.items)
  const otpRefs = useRef<Array<HTMLInputElement | null>>(Array(OTP_LENGTH).fill(null))
  const phoneRef = useRef<HTMLInputElement>(null)
  // Seconds until another code may be requested; the user service rate-limits OTPs.
  const [resendIn, setResendIn] = useState(0)
  const [resent, setResent] = useState(false)
  const [resending, setResending] = useState(false)

  useEffect(() => {
    if (step === 'otp') otpRefs.current[0]?.focus()
  }, [step])

  useEffect(() => {
    if (resendIn <= 0) return
    const t = window.setTimeout(() => setResendIn((s) => s - 1), 1000)
    return () => window.clearTimeout(t)
  }, [resendIn])

  const handlePhoneChange = (e: ChangeEvent<HTMLInputElement>) => {
    setPhone(normalizePhoneInput(e.target.value))
    setError('')
  }

  const handlePhoneSubmit = async () => {
    if (!/^9[0-9]{9}$/.test(phone)) {
      setError('شماره موبایل باید ۱۰ رقمی باشد و با ۹ شروع شود.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await requestOTP(phone)
      setStep('otp')
      setResendIn(RESEND_SECONDS)
      setResent(false)
    } catch (e) {
      setError(authErrorMessage(e, 'phone'))
    } finally {
      setLoading(false)
    }
  }

  // Once only: React's dev double-mount would otherwise send two codes.
  const autoSent = useRef(false)
  useEffect(() => {
    if (!autoSend || autoSent.current || !/^9[0-9]{9}$/.test(phone)) return
    autoSent.current = true
    void handlePhoneSubmit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoSend])

  const handleResend = async () => {
    setError('')
    setResent(false)
    setResending(true)
    try {
      await requestOTP(phone)
      setResendIn(RESEND_SECONDS)
      setOtp(Array(OTP_LENGTH).fill(''))
      setResent(true)
      otpRefs.current[0]?.focus()
    } catch (e) {
      setError(authErrorMessage(e, 'phone'))
    } finally {
      setResending(false)
    }
  }

  // Accepts Persian digits, and a whole code at once (SMS autofill or paste lands in one box).
  const handleOtpChange = async (index: number, value: string) => {
    let digits = toLatinDigits(value).replace(/\D/g, '')
    if (value && !digits) return
    // Typing into a filled box: keep only the new keystroke.
    if (otp[index] && digits.length === 2) {
      digits = digits.startsWith(otp[index]) ? digits.slice(1) : digits.slice(0, 1)
    }
    const next = [...otp]
    if (digits.length <= 1) {
      next[index] = digits
    } else {
      const start = digits.length >= OTP_LENGTH ? 0 : index
      digits
        .slice(0, OTP_LENGTH - start)
        .split('')
        .forEach((d, i) => (next[start + i] = d))
    }
    setOtp(next)
    const firstEmpty = next.findIndex((d) => d === '')
    if (digits && firstEmpty !== -1) otpRefs.current[firstEmpty]?.focus()
    if (next.every((d) => d !== '')) {
      setLoading(true)
      setError('')
      try {
        await verifyOTP(phone, next.join(''))
        // Checkout sends the local cart's lines with the order, so it must survive sign-in.
        // The server copy is best-effort: a failed push must not turn a good code into an error.
        const qtyByProduct = new Map<string, number>()
        for (const it of localCartItems) {
          qtyByProduct.set(it.id, (qtyByProduct.get(it.id) ?? 0) + it.qty)
        }
        for (const [id, qty] of qtyByProduct) setCartItem(id, qty).catch(() => {})
        syncWishlist().catch(() => {})
        onClose()
      } catch (e) {
        setError(authErrorMessage(e, 'otp'))
        setOtp(Array(OTP_LENGTH).fill(''))
        otpRefs.current[0]?.focus()
      } finally {
        setLoading(false)
      }
    }
  }

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus()
    }
  }

  return (
    <Modal
      onClose={onClose}
      ariaLabelledBy="login-title"
      size="sm"
      sheetOnPhone
      initialFocus={step === 'phone' ? phoneRef : undefined}
      className="pt-[52px] px-10 pb-10 text-center max-[640px]:pt-10 max-[640px]:px-5 max-[640px]:pb-[calc(28px+env(safe-area-inset-bottom))]"
    >
      <button
        className="absolute top-2.5 end-2.5 w-11 h-11 grid place-items-center text-muted rounded-full transition-[color,background] duration-[var(--dur-fast)] hover:text-ink hover:bg-bg-2"
        onClick={onClose}
        aria-label="بستن"
      >
        <Icon name="close" size={16} />
      </button>

      {message && (
        <p className="text-[13px] text-ink-2 bg-bg-2 border border-rule rounded-sm px-3 py-2 -mt-2 mb-4 text-center leading-[1.7]">
          {message}
        </p>
      )}

      <h2 id="login-title" className="t-h3 text-ink m-0 mb-2 mt-2">
        {step === 'phone' ? 'ورود یا ثبت‌نام' : 'تأیید شماره'}
      </h2>
      <p className="text-[13px] text-muted m-0 mb-7 leading-[1.8]">
        {step === 'phone' ? (
          'شماره موبایل خود را وارد کنید.'
        ) : (
          <>
            کد {toFa(OTP_LENGTH)} رقمی را که به شماره{' '}
            <bdi dir="ltr" className="text-ink-2 [font-feature-settings:'tnum']">
              {toFa(`0${phone}`)}
            </bdi>{' '}
            فرستادیم، وارد کنید.
          </>
        )}
      </p>

      {step === 'phone' ? (
        <div className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1.5 text-start">
            <div
              className={`flex items-stretch [direction:ltr] border rounded-sm overflow-hidden bg-bg transition-[border-color] duration-[var(--dur-fast)] focus-within:border-ink ${error ? 'border-sale' : 'border-field'}`}
            >
              <span className="flex items-center px-[11px] text-[13px] text-muted bg-surface border-e border-rule whitespace-nowrap select-none shrink-0">
                +۹۸
              </span>
              <input
                ref={phoneRef}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                aria-label="شماره موبایل"
                aria-invalid={!!error}
                aria-describedby={error ? 'login-error' : undefined}
                placeholder="۹۱۲ ۳۴۵ ۶۷۸۹"
                value={toFa(phone)}
                onChange={handlePhoneChange}
                onKeyDown={(e) => e.key === 'Enter' && handlePhoneSubmit()}
                className="flex-1 min-w-0 border-none outline-none bg-transparent px-[14px] py-3 text-[16px] sm:text-[14px] text-ink [direction:ltr] [font-feature-settings:'tnum'] placeholder:text-muted placeholder:font-body"
              />
            </div>
            {error && (
              <span
                id="login-error"
                className="text-[12.5px] text-sale text-center mt-0.5"
                role="alert"
              >
                {error}
              </span>
            )}
          </div>
          <Button
            className="w-full justify-center h-[50px]"
            onClick={handlePhoneSubmit}
            isLoading={loading}
          >
            {loading ? 'در حال ارسال کد…' : 'دریافت کد تأیید'}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3.5">
          <div className="flex gap-3 justify-center" dir="ltr">
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={(el) => {
                  otpRefs.current[i] = el
                }}
                type="text"
                inputMode="numeric"
                autoComplete={i === 0 ? 'one-time-code' : 'off'}
                aria-label={`رقم ${toFa(i + 1)} از ${toFa(OTP_LENGTH)}`}
                aria-describedby={error ? 'login-error' : undefined}
                value={toFa(digit)}
                onChange={(e) => handleOtpChange(i, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(i, e)}
                className={`w-14 h-[56px] text-center text-[22px] [font-feature-settings:'tnum'] border-[1.5px] border-field rounded-[var(--radius)] bg-bg text-plum outline-none transition-[border-color,box-shadow] duration-[var(--dur-fast)] font-semibold focus:border-plum focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-plum)_14%,transparent)] max-[640px]:w-12 max-[640px]:h-[52px] max-[640px]:text-[20px]${loading ? ' opacity-40' : ''}`}
                // readOnly, not disabled: a wrong code can put focus (and the phone keyboard)
                // straight back in the first box.
                readOnly={loading}
                aria-busy={loading || undefined}
                dir="ltr"
              />
            ))}
          </div>
          {error && (
            <span
              id="login-error"
              className="text-[12.5px] text-sale text-center block"
              role="alert"
            >
              {error}
            </span>
          )}
          <div className="text-[13px] text-muted text-center min-h-5" role="status">
            {loading ? 'در حال تأیید…' : resent ? 'کد تازه ارسال شد.' : ''}
          </div>
          <div className="flex items-center justify-center gap-x-5 gap-y-1 flex-wrap">
            <button
              type="button"
              className="text-[13px] text-ink-2 min-h-11 cursor-pointer underline underline-offset-4 transition-colors duration-[var(--dur-fast)] hover:text-plum disabled:no-underline disabled:text-muted disabled:cursor-default"
              onClick={handleResend}
              disabled={resendIn > 0 || loading || resending}
            >
              {resending
                ? 'در حال ارسال…'
                : resendIn > 0
                  ? `ارسال مجدد کد (${toFa(Math.floor(resendIn / 60))}:${toFa(String(resendIn % 60).padStart(2, '0'))})`
                  : 'ارسال مجدد کد'}
            </button>
            <button
              type="button"
              className="text-[13px] text-muted min-h-11 cursor-pointer underline underline-offset-4 transition-colors duration-[var(--dur-fast)] hover:text-plum"
              onClick={() => {
                setStep('phone')
                setOtp(Array(OTP_LENGTH).fill(''))
                setError('')
                // The pressed button is gone with this step; hand focus to the number.
                requestAnimationFrame(() => phoneRef.current?.focus())
              }}
            >
              ویرایش شماره
            </button>
          </div>
        </div>
      )}

      <p className="text-[13px] text-muted mt-6 mb-0 leading-[1.8]">
        با ورود،{' '}
        {/* A new tab: opened from checkout's Pay, leaving would drop the form and the payment. */}
        <a
          href="/terms"
          target="_blank"
          rel="noopener"
          className="text-plum underline underline-offset-4"
        >
          قوانین و مقررات لوکسرا
          <span className="sr-only"> (در زبانه‌ی جدید)</span>
        </a>{' '}
        را می‌پذیرید.
      </p>
    </Modal>
  )
}

export default LoginModal
