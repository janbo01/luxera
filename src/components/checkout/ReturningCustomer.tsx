import { type FC, type SubmitEvent, useId, useRef, useState } from 'react'
import Icon from '../icons/Icon'
import { Button } from '../ui/Button'
import { normalizePhoneInput, toFa } from '../../utils/format'
import {
  forgetLastSignIn,
  maskPhone,
  readLastSignIn,
  type LastSignIn,
} from '../../utils/lastSignIn'

interface Props {
  /** Opens the sign-in dialog; with a number it lands straight on the code boxes. */
  onSignIn: (phone?: string) => void
}

const PERKS = ['آدرس‌ها خودکار پر می‌شود', 'سبد خرید شما می‌ماند', 'امتیاز باشگاه قابل استفاده است']

/**
 * Top of the guest checkout: a returning customer signs in here instead of typing the
 * address again. A device that signed in before is greeted by its (masked) number.
 */
const ReturningCustomer: FC<Props> = ({ onSignIn }) => {
  const uid = useId()
  // Checkout renders client-only, so localStorage can be read on the first render.
  const [known, setKnown] = useState<LastSignIn | null>(readLastSignIn)

  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')

  const submit = (e: SubmitEvent) => {
    e.preventDefault()
    if (!/^9\d{9}$/.test(phone)) {
      setError('شماره موبایل باید ۱۰ رقمی باشد و با ۹ شروع شود.')
      return
    }
    onSignIn(phone)
  }

  // The button that was clicked disappears; keyboard focus goes to the field that replaces it.
  const phoneRef = useRef<HTMLInputElement>(null)
  const notMe = () => {
    forgetLastSignIn()
    setKnown(null)
    requestAnimationFrame(() => phoneRef.current?.focus())
  }

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className="relative overflow-hidden mb-3 rounded-[var(--radius)] border border-rule bg-surface px-7 py-6 max-[640px]:px-[18px] max-[640px]:py-5"
    >
      {/* A soft disc in the corner: the card reads as an invitation, not another form. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -end-16 size-56 rounded-full bg-petal max-[640px]:size-40 max-[640px]:-top-12 max-[640px]:-end-12"
      />
      {/* Avatar and title share a row; on phones the body takes the card's full width. */}
      <div className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-[18px] max-[640px]:gap-x-3 items-center">
        <span
          aria-hidden="true"
          className="grid place-items-center size-12 rounded-full bg-plum text-bg shrink-0 text-[18px] font-semibold max-[640px]:size-[42px]"
        >
          {known?.firstName ? known.firstName.slice(0, 1) : <Icon name="user" size={20} />}
        </span>

        <h2 id={`${uid}-title`} className="m-0 text-[18px] font-semibold text-ink">
          {known
            ? known.firstName
              ? `${known.firstName}، خوش برگشتید`
              : 'خوش برگشتید'
            : 'قبلاً از لوکسرا خرید کرده‌اید؟'}
        </h2>

        <div className="col-start-2 max-[640px]:col-start-1 max-[640px]:col-span-2 min-w-0">
          {known ? (
            <>
              <p className="m-0 mt-1.5 mb-4 text-[13.5px] leading-[1.9] text-ink-2">
                آخرین ورود از این دستگاه با{' '}
                <bdi
                  dir="ltr"
                  className="whitespace-nowrap [font-feature-settings:'tnum'] text-ink"
                >
                  {maskPhone(known.phone)}
                </bdi>
                . با یک کد پیامکی وارد شوید تا آدرس‌ها و امتیاز باشگاه خودکار بیاید.
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <Button
                  type="button"
                  className="max-[480px]:w-full justify-center"
                  onClick={() => onSignIn(known.phone)}
                >
                  ارسال کد به همین شماره
                </Button>
                <button
                  type="button"
                  onClick={notMe}
                  className="max-[480px]:mx-auto min-h-11 text-[13.5px] text-copper-dark underline underline-offset-4 hover:text-plum"
                >
                  با شماره‌ی دیگر
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="m-0 mt-1.5 mb-4 text-[13.5px] leading-[1.9] text-ink-2">
                وارد شوید تا آدرس‌های ذخیره‌شده، امتیاز باشگاه و سفارش‌هایتان خودکار بیاید. رمز لازم
                نیست؛ فقط یک کد پیامکی.
              </p>
              {/* One control: the button sits inside the field's border at its end, so the
                  pair reads as a single step instead of a form plus a big pill. */}
              <form onSubmit={submit} noValidate className="max-w-[480px] flex flex-col gap-1.5">
                <label htmlFor={`${uid}-phone`} className="sr-only">
                  شماره‌ی موبایل
                </label>
                <div
                  className={`flex items-stretch h-[54px] p-1 border rounded-sm bg-bg transition-[border-color,box-shadow] duration-[var(--dur-fast)] focus-within:border-ink focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-ink)_8%,transparent)] ${error ? 'border-sale' : 'border-field'}`}
                >
                  <div className="flex-1 min-w-0 flex items-stretch [direction:ltr]">
                    <span className="flex items-center ps-2.5 pe-2.5 text-[13px] text-muted border-e border-rule select-none shrink-0">
                      +۹۸
                    </span>
                    <input
                      ref={phoneRef}
                      id={`${uid}-phone`}
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      dir="ltr"
                      placeholder="۹۱۲ ۳۴۵ ۶۷۸۹"
                      aria-invalid={!!error || undefined}
                      aria-describedby={error ? `${uid}-err` : undefined}
                      value={toFa(phone)}
                      onChange={(e) => {
                        setPhone(normalizePhoneInput(e.target.value))
                        setError('')
                      }}
                      className="flex-1 min-w-0 border-none outline-none bg-transparent px-3 text-[16px] sm:text-[14px] text-ink [font-feature-settings:'tnum'] placeholder:text-muted placeholder:font-body"
                    />
                  </div>
                  <button
                    type="submit"
                    className="shrink-0 inline-flex items-center gap-1.5 px-4 max-[400px]:px-3 rounded-[calc(var(--radius-sm)-4px)] bg-ink text-bg text-[13.5px] font-medium whitespace-nowrap transition-colors duration-[var(--dur-fast)] hover:bg-plum focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    دریافت کد
                    <Icon name="arrow-left" size={14} strokeWidth={1.8} />
                  </button>
                </div>
                {error && (
                  <span id={`${uid}-err`} role="alert" className="text-[12.5px] text-sale">
                    {error}
                  </span>
                )}
              </form>
            </>
          )}

          <ul className="m-0 mt-4 p-0 list-none flex flex-wrap gap-x-[18px] gap-y-1.5 text-[13px] text-ink-2">
            {PERKS.map((p) => (
              <li key={p} className="flex items-center gap-1.5">
                <Icon name="check" size={14} strokeWidth={2.2} className="text-ok shrink-0" />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export default ReturningCustomer
