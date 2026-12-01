import { type FC, type ChangeEvent, useState, useRef, useEffect } from 'react'
import Icon from '../icons/Icon'
import Wordmark from '../shared/Wordmark'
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
}

type Step = 'phone' | 'otp'

const OTP_LENGTH = 4

/** The user service answers in English; shoppers read Persian. */
function authErrorMessage(err: unknown, step: Step): string {
  const status = err instanceof HttpError ? err.status : 0
  if (status === 429) return 'درخواست‌ها زیاد بود. یک دقیقه‌ی دیگر دوباره تلاش کنید.'
  if (status === 400 && step === 'phone') return 'شماره موبایل معتبر وارد کنید'
  if (status === 400 || status === 401) return 'کد اشتباه است یا منقضی شده. دوباره وارد کنید.'
  if (status === 0) return 'اتصال برقرار نشد. اینترنت را بررسی کنید و دوباره تلاش کنید.'
  return step === 'phone'
    ? 'ارسال کد انجام نشد. چند لحظه‌ی دیگر دوباره تلاش کنید.'
    : 'تأیید کد انجام نشد. چند لحظه‌ی دیگر دوباره تلاش کنید.'
}

const LoginModal: FC<Props> = ({ onClose, message, initialPhone }) => {
  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState(() => normalizePhoneInput(initialPhone ?? ''))
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''))
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const requestOTP = useAuthStore((s) => s.requestOTP)
  const verifyOTP = useAuthStore((s) => s.verifyOTP)
  const syncWishlist = useWishlistStore((s) => s.syncFromServer)
  const localCartItems = useCartStore((s) => s.items)
  const otpRefs = useRef<Array<HTMLInputElement | null>>(Array(OTP_LENGTH).fill(null))

  useEffect(() => {
    if (step === 'otp') otpRefs.current[0]?.focus()
  }, [step])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const handlePhoneChange = (e: ChangeEvent<HTMLInputElement>) => {
    setPhone(normalizePhoneInput(e.target.value))
    setError('')
  }

  const handlePhoneSubmit = async () => {
    if (!/^9[0-9]{9}$/.test(phone)) {
      setError('شماره موبایل معتبر وارد کنید')
      return
    }
    setError('')
    setLoading(true)
    try {
      await requestOTP(phone)
      setStep('otp')
    } catch (e) {
      setError(authErrorMessage(e, 'phone'))
    } finally {
      setLoading(false)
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
    <div
      className="fixed inset-0 bg-ink/50 backdrop-blur-[6px] z-[200] flex items-center justify-center p-6"
      onClick={onClose}
      role="dialog"
      aria-modal
      aria-label="ورود به حساب"
    >
      <div
        className="bg-surface border border-rule rounded-[var(--radius)] pt-[52px] px-10 pb-10 w-full max-w-[420px] relative text-center max-[640px]:pt-10 max-[640px]:px-5 max-[640px]:pb-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute top-2.5 left-2.5 w-11 h-11 grid place-items-center text-muted rounded-full transition-[color,background] hover:text-ink hover:bg-bg-2"
          onClick={onClose}
          aria-label="بستن"
        >
          <Icon name="close" size={16} />
        </button>

        {/* h-[1lh] keeps the line box the text had, so the mark sits where its glyphs did */}
        <div className="flex justify-center items-center h-[1lh] text-[26px] text-plum mb-1.5">
          <Wordmark weight={500} tracking={0.2} />
        </div>
        <div className="text-[13px] text-muted mb-6">لوکسرا</div>
        <div className="w-8 h-px bg-dust-rose mx-auto mb-6" />

        {message && (
          <p className="text-[13px] text-ink-2 bg-bg-2 border border-rule rounded-sm px-3 py-2 -mt-2 mb-4 text-center leading-[1.7]">
            {message}
          </p>
        )}

        <h2 className="font-heading text-[18px] font-bold text-ink m-0 mb-2">
          {step === 'phone' ? 'ورود / ثبت‌نام' : 'تأیید شماره'}
        </h2>
        <p className="text-[13px] text-muted m-0 mb-7 leading-[1.8]">
          {step === 'phone'
            ? 'با شماره موبایل وارد شوید'
            : `کد ${toFa(OTP_LENGTH)} رقمی ارسال شده به ‎+98${phone} را وارد کنید`}
        </p>

        {step === 'phone' ? (
          <div className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5 text-right">
              <div
                className={`flex items-stretch [direction:ltr] border rounded-sm overflow-hidden bg-bg transition-[border-color] duration-150 focus-within:border-ink ${error ? 'border-sale' : 'border-field'}`}
              >
                <span className="flex items-center px-[11px] text-[13px] font-mono text-muted bg-surface border-r border-rule whitespace-nowrap select-none shrink-0">
                  +98
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  aria-label="شماره موبایل"
                  aria-invalid={!!error}
                  placeholder="۹۱۲ ۳۴۵ ۶۷۸۹"
                  value={phone}
                  onChange={handlePhoneChange}
                  onKeyDown={(e) => e.key === 'Enter' && handlePhoneSubmit()}
                  maxLength={10}
                  autoFocus
                  className="flex-1 min-w-0 border-none outline-none bg-transparent px-[14px] py-3 text-[16px] sm:text-[14px] text-ink [direction:ltr] font-mono placeholder:text-muted placeholder:font-body placeholder:tracking-normal"
                />
              </div>
              {error && (
                <span className="text-[12.5px] text-sale text-center mt-0.5" role="alert">
                  {error}
                </span>
              )}
            </div>
            <button
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-[15px] font-body font-medium tracking-[0.01em] border border-plum bg-plum text-bg rounded-full transition-all duration-200 cursor-pointer hover:bg-plum-2 hover:border-plum-2 hover:-translate-y-px w-full h-[50px]"
              onClick={handlePhoneSubmit}
              disabled={loading}
            >
              {loading ? (
                <span className="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : (
                'دریافت کد تأیید'
              )}
            </button>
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
                  value={digit}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(i, e)}
                  className="w-16 h-[68px] text-center text-[26px] font-mono border-[1.5px] border-field rounded-[var(--radius)] bg-bg text-plum outline-none transition-[border-color,box-shadow] font-semibold disabled:opacity-40 focus:border-plum focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-plum)_14%,transparent)] max-[640px]:w-14 max-[640px]:h-[60px] max-[640px]:text-[22px]"
                  disabled={loading}
                  dir="ltr"
                />
              ))}
            </div>
            {error && (
              <span className="text-[12.5px] text-sale text-center block" role="alert">
                {error}
              </span>
            )}
            {loading && <div className="text-[13px] text-muted text-center">در حال تأیید…</div>}
            <button
              className="text-[13px] text-muted text-center min-h-11 cursor-pointer underline underline-offset-4 transition-colors hover:text-plum bg-transparent border-0 p-0"
              onClick={() => {
                setStep('phone')
                setOtp(Array(OTP_LENGTH).fill(''))
              }}
            >
              تغییر شماره یا ارسال مجدد کد
            </button>
          </div>
        )}

        <p className="text-[13px] text-muted mt-6 leading-[1.8]">
          با ورود،{' '}
          <a href="/terms" onClick={onClose} className="text-plum underline underline-offset-4">
            قوانین و مقررات لوکسرا
          </a>{' '}
          را می‌پذیرید.
        </p>
      </div>
    </div>
  )
}

export default LoginModal
