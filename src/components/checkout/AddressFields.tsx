import type { FC, ReactNode, Ref } from 'react'
import Icon from '../icons/Icon'
import {
  isValidMobile,
  normalizePhoneInput,
  toFa,
  toLatinDigits,
  toLocalPhone,
} from '../../utils/format'
import { scrollBehavior } from '../../utils/motion'
import { PROVINCES, CITIES_BY_PROVINCE } from '../../data/locations'
import type { AddressForm } from '../../types'

export type AddressField = 'name' | 'phone' | 'province' | 'city' | 'street' | 'postal'

export interface AddressIssue {
  field: AddressField
  /** What is missing, for a summary line. */
  label: string
  /** Shown under the field. */
  message: string
}

/** Everything checkout needs before it can ship; the address book uses the same rules. */
export function addressIssues(addr: AddressForm): AddressIssue[] {
  const issues: (AddressIssue | false)[] = [
    !addr.name.trim() && {
      field: 'name',
      label: 'نام و نام خانوادگی',
      message: 'نام و نام خانوادگی گیرنده را وارد کنید.',
    },
    !isValidMobile(addr.phone) && {
      field: 'phone',
      label: 'شماره‌ی موبایل ۱۰ رقمی',
      message: addr.phone.trim()
        ? 'شماره را بدون صفر اول وارد کنید: ۱۰ رقم که با ۹ شروع می‌شود.'
        : 'شماره‌ی موبایل گیرنده را بنویسید.',
    },
    !addr.province && { field: 'province', label: 'استان', message: 'استان را انتخاب کنید.' },
    !addr.city.trim() && { field: 'city', label: 'شهر', message: 'نام شهر را بنویسید.' },
    !addr.street.trim() && {
      field: 'street',
      label: 'آدرس دقیق',
      message: 'خیابان، کوچه و پلاک را بنویسید.',
    },
    !/^\d{10}$/.test(toLatinDigits(addr.postal)) && {
      field: 'postal',
      label: 'کد پستی ۱۰ رقمی',
      message: 'کد پستی ۱۰ رقم است.',
    },
  ]
  return issues.filter((x): x is AddressIssue => Boolean(x))
}

/** One field change. A new province clears a city picked from the old province's list, but
 *  keeps a typed or autofilled one (autofill may set the city before the province). */
export function applyAddressField(
  prev: AddressForm,
  field: keyof AddressForm,
  value: string,
): AddressForm {
  const next = { ...prev, [field]: value }
  if (
    field === 'province' &&
    (CITIES_BY_PROVINCE[prev.province] ?? []).includes(prev.city.trim())
  ) {
    next.city = ''
  }
  return next
}

/** Scrolls to and focuses the first field with a problem. */
export function focusFirstIssue(idPrefix: string, issues: AddressIssue[]): void {
  const el = issues[0] && document.getElementById(`${idPrefix}-${issues[0].field}`)
  if (!el) return
  el.scrollIntoView({ block: 'center', behavior: scrollBehavior() })
  el.focus({ preventScroll: true })
}

const SELECT_BG = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%237A6555' stroke-width='1.8' stroke-linecap='round'><path d='m6 9 6 6 6-6'/></svg>")`

const FOCUS =
  'focus:border-ink focus:bg-surface focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-ink)_8%,transparent)]'
const inputCls = `bg-bg border rounded-sm px-4 py-[13px] text-[15px] text-ink transition font-body w-full outline-none placeholder:text-muted placeholder:font-light ${FOCUS}`
const selectCls = `appearance-none bg-bg border rounded-sm px-4 py-[13px] pe-[38px] text-[15px] text-ink font-body w-full outline-none cursor-pointer bg-no-repeat bg-[position:left_14px_center] bg-[length:14px] disabled:opacity-50 ${FOCUS}`
const fieldCls = 'flex flex-col gap-2 min-w-0'
const labelCls = 'text-[14px] font-medium text-ink flex items-center gap-1.5'
const reqSpan = (
  <span className="text-sale text-[14px] leading-none" aria-hidden="true">
    *
  </span>
)
const optCls = 'text-[12px] text-muted font-normal'
const edge = (bad: boolean) => (bad ? 'border-sale' : 'border-field')

interface AddressFieldsProps {
  idPrefix: string
  addr: AddressForm
  onChange: (field: keyof AddressForm, value: string) => void
  /** Field messages, passed once the shopper has tried to continue. */
  errors?: Partial<Record<AddressField, string>>
  /** The optional label («خانه»): only when the address is saved to an account. */
  showLabel?: boolean
  /** The name input, for a dialog that opens focused on it. */
  nameRef?: Ref<HTMLInputElement>
  /** Checkout, signed out: offer sign-in once a valid number is typed. */
  onSignIn?: (phone: string) => void
  className?: string
}

const AddressFields: FC<AddressFieldsProps> = ({
  idPrefix,
  addr,
  onChange,
  errors = {},
  showLabel = false,
  nameRef,
  onSignIn,
  className = 'grid grid-cols-2 gap-[18px] max-sm:grid-cols-1',
}) => {
  const id = (f: string) => `${idPrefix}-${f}`
  // Suggestions only: towns outside the list are typed in.
  const cities = CITIES_BY_PROVINCE[addr.province] ?? []
  const a11y = (f: AddressField) => ({
    id: id(f),
    'aria-invalid': errors[f] ? true : undefined,
    'aria-describedby': errors[f] ? `${id(f)}-err` : undefined,
    'aria-required': true,
  })
  const message = (f: AddressField): ReactNode =>
    errors[f] ? (
      <span id={`${id(f)}-err`} className="text-[12.5px] text-sale leading-[1.6]">
        {errors[f]}
      </span>
    ) : null

  return (
    <div className={className}>
      <div className={fieldCls}>
        <label htmlFor={id('name')} className={labelCls}>
          نام و نام خانوادگی {reqSpan}
        </label>
        <input
          {...a11y('name')}
          ref={nameRef}
          autoComplete="name"
          className={`${inputCls} ${edge(!!errors.name)}`}
          value={addr.name}
          onChange={(e) => onChange('name', e.target.value)}
          placeholder="نام گیرنده‌ی سفارش"
        />
        {message('name')}
      </div>

      <div className={fieldCls}>
        <label htmlFor={id('phone')} className={labelCls}>
          شماره‌ی موبایل {reqSpan}
        </label>
        <div
          className={`flex items-stretch [direction:ltr] border rounded-sm overflow-hidden bg-bg transition-[border-color] duration-[var(--dur-fast)] focus-within:border-ink ${edge(!!errors.phone)}`}
        >
          <span className="flex items-center px-[11px] text-[13px] text-muted bg-surface border-e border-rule whitespace-nowrap select-none shrink-0">
            +۹۸
          </span>
          <input
            {...a11y('phone')}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            dir="ltr"
            placeholder="۹۱۲ ۰۰۰ ۰۰۰۰"
            value={toFa(toLocalPhone(addr.phone))}
            onChange={(e) => onChange('phone', normalizePhoneInput(e.target.value))}
            className="flex-1 min-w-0 border-none outline-none bg-transparent px-[14px] py-3 text-[14px] text-ink [direction:ltr] [font-feature-settings:'tnum'] placeholder:text-muted placeholder:font-body"
          />
        </div>
        {errors.phone
          ? message('phone')
          : isValidMobile(addr.phone) &&
            (onSignIn ? (
              <span className="text-[12.5px] leading-[1.8] text-ink-2 -mt-0.5">
                با این شماره قبلاً خرید کرده‌اید؟{' '}
                <button
                  type="button"
                  onClick={() => onSignIn(normalizePhoneInput(addr.phone))}
                  className="min-h-6 text-copper-dark underline underline-offset-4 hover:text-plum"
                >
                  با کد پیامکی وارد شوید
                </button>{' '}
                تا آدرس ذخیره‌شده بیاید.
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-[12px] text-ok -mt-0.5 [&_svg]:w-3 [&_svg]:h-3">
                <Icon name="check" size={12} strokeWidth={2} />
                شماره‌ی موبایل معتبر است
              </span>
            ))}
      </div>

      <div className={fieldCls}>
        <label htmlFor={id('province')} className={labelCls}>
          استان {reqSpan}
        </label>
        <select
          {...a11y('province')}
          autoComplete="address-level1"
          className={`${selectCls} ${edge(!!errors.province)}`}
          style={{ backgroundImage: SELECT_BG }}
          value={addr.province}
          onChange={(e) => onChange('province', e.target.value)}
        >
          <option value="">انتخاب استان</option>
          {PROVINCES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        {message('province')}
      </div>

      <div className={fieldCls}>
        <label htmlFor={id('city')} className={labelCls}>
          شهر {reqSpan}
        </label>
        <input
          {...a11y('city')}
          autoComplete="address-level2"
          list={cities.length ? id('city-list') : undefined}
          className={`${inputCls} ${edge(!!errors.city)}`}
          value={addr.city}
          onChange={(e) => onChange('city', e.target.value)}
          placeholder={addr.province ? 'انتخاب یا نوشتن نام شهر' : 'نام شهر'}
        />
        {cities.length > 0 && (
          <datalist id={id('city-list')}>
            {cities.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        )}
        {message('city')}
      </div>

      <div className={`${fieldCls} col-span-full`}>
        <label htmlFor={id('street')} className={labelCls}>
          آدرس دقیق {reqSpan}
        </label>
        <textarea
          {...a11y('street')}
          autoComplete="street-address"
          className={`${inputCls} ${edge(!!errors.street)} resize-y min-h-24 leading-[1.7]`}
          value={addr.street}
          onChange={(e) => onChange('street', e.target.value)}
          placeholder="خیابان، کوچه، پلاک، واحد"
        />
        {message('street')}
      </div>

      <div className={fieldCls}>
        <label htmlFor={id('postal')} className={labelCls}>
          کد پستی {reqSpan}
          <span className={optCls}>(۱۰ رقم)</span>
        </label>
        <input
          {...a11y('postal')}
          className={`${inputCls} ${edge(!!errors.postal)} [font-feature-settings:'tnum']`}
          value={toFa(addr.postal)}
          onChange={(e) =>
            onChange('postal', toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 10))
          }
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="بدون خط تیره"
          dir={addr.postal ? 'ltr' : 'rtl'}
        />
        {message('postal')}
      </div>

      {showLabel && (
        <div className={fieldCls}>
          <label htmlFor={id('label')} className={labelCls}>
            عنوان آدرس <span className={optCls}>(اختیاری)</span>
          </label>
          <input
            id={id('label')}
            autoComplete="off"
            className={`${inputCls} border-field`}
            value={addr.label}
            onChange={(e) => onChange('label', e.target.value)}
            placeholder="مثلاً: خانه، محل کار"
          />
        </div>
      )}
    </div>
  )
}

export default AddressFields
