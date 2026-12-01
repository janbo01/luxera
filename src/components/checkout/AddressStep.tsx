import { type FC, type ChangeEvent, useCallback } from 'react'
import Icon from '../icons/Icon'
import { toFa, normalizePhoneInput, toLocalPhone } from '../../utils/format'
import { PROVINCES, CITIES_BY_PROVINCE } from '../../data/locations'
import type { AddressForm, Address } from '../../types'

/** saved: a saved address is picked, no form · new: blank form, saved when paying ·
 *  edit: form for the picked saved address, saved back to it. */
export type AddressMode = 'saved' | 'new' | 'edit'

interface AddressStepProps {
  mode: AddressMode
  addr: AddressForm
  savedAddresses: Address[]
  selectedAdr: string | null
  orderNotes: string
  /** Labels of required fields still empty or invalid; the CTA stays disabled until none. */
  addrMissing: string[]
  saveDefault: boolean
  savingEdit: boolean
  editError: string
  onSelectSaved: (adr: Address) => void
  onEditSaved: (adr: Address) => void
  onAddNew: () => void
  onCancelForm: () => void
  onAddrChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void
  onSaveDefaultChange: (v: boolean) => void
  onNotesChange: (v: string) => void
  onSaveEdit: () => void
  onNext: () => void
}

const SELECT_BG = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%237A6555' stroke-width='1.8' stroke-linecap='round'><path d='m6 9 6 6 6-6'/></svg>")`

const inputCls =
  'bg-bg border border-field rounded-sm px-4 py-[13px] text-[15px] text-ink transition-all font-body w-full outline-none placeholder:text-muted placeholder:font-light focus:border-ink focus:bg-surface focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-ink)_8%,transparent)]'
const selectCls =
  'appearance-none bg-bg border border-field rounded-sm px-4 py-[13px] pl-[38px] text-[15px] text-ink font-body w-full outline-none cursor-pointer bg-no-repeat bg-[position:left_14px_center] bg-[length:14px] focus:border-ink focus:bg-surface focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-ink)_8%,transparent)] disabled:opacity-50'
const textareaCls = `${inputCls} resize-y min-h-24 leading-[1.7]`
const fieldCls = 'flex flex-col gap-2 min-w-0'
const labelCls = 'text-[14px] font-medium text-ink flex items-center gap-1.5'
const reqSpan = <span className="text-sale text-[14px] leading-none">*</span>
const optCls = 'font-mono text-[12px] text-muted font-normal'

const AddressStep: FC<AddressStepProps> = ({
  mode,
  addr,
  savedAddresses,
  selectedAdr,
  orderNotes,
  addrMissing,
  saveDefault,
  savingEdit,
  editError,
  onSelectSaved,
  onEditSaved,
  onAddNew,
  onCancelForm,
  onAddrChange,
  onSaveDefaultChange,
  onNotesChange,
  onSaveEdit,
  onNext,
}) => {
  const hasSaved = savedAddresses.length > 0
  const editing = savedAddresses.find((a) => a.id === selectedAdr)
  const cities = CITIES_BY_PROVINCE[addr.province] ?? []
  // A saved city outside today's list still shows instead of reading as unpicked.
  const cityOptions = addr.city && !cities.includes(addr.city) ? [addr.city, ...cities] : cities

  const handlePhoneChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const syntheticEvent = {
        ...e,
        target: { ...e.target, name: 'phone', value: normalizePhoneInput(e.target.value) },
      } as ChangeEvent<HTMLInputElement>
      onAddrChange(syntheticEvent)
    },
    [onAddrChange],
  )

  return (
    <section className="bg-surface rounded-[var(--radius)] border border-rule px-9 pt-9 pb-8 max-[640px]:px-5 max-[640px]:py-6">
      {/* Pane header */}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 mb-7 pb-5 border-b border-rule">
        <h2 className="font-heading text-[22px] font-semibold m-0 leading-[1.2] flex items-center gap-3 whitespace-nowrap">
          <span className="w-8 h-8 rounded-full bg-bg-2 grid place-items-center text-copper shrink-0 [&_svg]:w-[18px] [&_svg]:h-[18px]">
            <Icon name="location" size={18} strokeWidth={1.8} />
          </span>
          آدرسِ تحویل
        </h2>
        <span className="flex items-center gap-1.5 text-[13px] text-muted [&_svg]:w-3 [&_svg]:h-3 [&_svg]:text-ok">
          <Icon name="shield" size={14} strokeWidth={1.8} />
          اطلاعات شما محرمانه می‌ماند
        </span>
      </div>

      {/* Address book */}
      {hasSaved && (
        <div
          className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-2.5 mb-[22px] max-[1100px]:grid-cols-2 max-[640px]:grid-cols-1"
          role="radiogroup"
          aria-label="آدرس‌های ذخیره‌شده"
        >
          {savedAddresses.map((adr) => {
            const isOn = selectedAdr === adr.id && mode !== 'new'
            return (
              <div key={adr.id} className="relative">
                <label
                  htmlFor={`adr-${adr.id}`}
                  className={`relative h-full px-4 pt-4 pb-12 border rounded-sm cursor-pointer transition-[border-color,background,box-shadow] flex flex-col gap-1.5 text-right hover:border-ink-2 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink has-[:focus-visible]:ring-offset-1 ${
                    isOn
                      ? 'border-ink bg-surface-2 shadow-[inset_0_0_0_1px_var(--color-ink)]'
                      : 'border-rule bg-bg'
                  }`}
                >
                  <input
                    type="radio"
                    id={`adr-${adr.id}`}
                    name="saved-address"
                    value={adr.id}
                    checked={isOn}
                    onChange={() => onSelectSaved(adr)}
                    className="sr-only"
                  />
                  {/* Check circle */}
                  <span
                    className={`absolute top-3 left-3 w-5 h-5 rounded-full border-[1.5px] grid place-items-center transition-all [&_svg]:w-2.5 [&_svg]:h-2.5 [&_svg]:stroke-[2.5] ${
                      isOn
                        ? 'bg-ink border-ink text-bg [&_svg]:opacity-100'
                        : 'bg-white border-rule text-white [&_svg]:opacity-0'
                    }`}
                  >
                    <Icon name="check" size={16} strokeWidth={2.5} />
                  </span>
                  <span className="text-[13px] text-copper">
                    {adr.label}
                    {adr.isDefault ? ' · پیش‌فرض' : ''}
                  </span>
                  <span className="font-heading text-[14px] font-semibold">
                    {adr.fullName} · {adr.phone}
                  </span>
                  <span className="text-[13px] text-ink-2 leading-[1.5] line-clamp-2">
                    {adr.province}، {adr.city}، {adr.street}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => onEditSaved(adr)}
                  className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 min-h-9 px-3 rounded-full text-[12.5px] text-ink-2 bg-surface border border-rule cursor-pointer transition-colors duration-200 hover:text-ink hover:border-ink"
                  aria-label={`ویرایش آدرس ${adr.label || adr.street}`}
                >
                  <Icon name="edit" size={13} />
                  ویرایش
                </button>
              </div>
            )
          })}
          {/* Add new card */}
          <button
            type="button"
            className={`relative px-4 py-4 border border-dashed rounded-sm cursor-pointer grid place-items-center text-muted text-center gap-1.5 hover:border-ink-2 transition-colors focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-1 focus-visible:outline-none ${
              mode === 'new' ? 'border-ink bg-surface-2' : 'border-rule bg-bg'
            }`}
            onClick={onAddNew}
            aria-pressed={mode === 'new'}
          >
            <span className="w-8 h-8 rounded-full bg-bg-2 grid place-items-center text-ink [&_svg]:w-4 [&_svg]:h-4">
              <Icon name="plus" size={18} strokeWidth={1.8} />
            </span>
            <span className="text-[13px] font-medium text-ink-2">افزودنِ آدرسِ جدید</span>
          </button>
        </div>
      )}

      {mode !== 'saved' && (
        <>
          {hasSaved && (
            <div className="flex items-center justify-between gap-3 mt-[26px] mb-[18px] pt-[22px] border-t border-rule">
              <h3 className="font-heading text-[16px] font-semibold m-0">
                {mode === 'edit'
                  ? `ویرایشِ آدرسِ ${editing?.label ? `«${editing.label}»` : 'انتخاب‌شده'}`
                  : 'آدرسِ جدید'}
              </h3>
              <button
                type="button"
                onClick={onCancelForm}
                className="min-h-11 px-2 text-[13px] text-copper-dark underline underline-offset-4 cursor-pointer hover:text-plum"
              >
                انصراف
              </button>
            </div>
          )}

          {/* Form grid */}
          <div className="grid grid-cols-2 gap-[18px] max-[1100px]:grid-cols-1">
            {/* Label (optional) */}
            <div className={`${fieldCls} col-span-full`}>
              <label htmlFor="addr-label" className={labelCls}>
                برچسب <span className={optCls}>(اختیاری)</span>
              </label>
              <div className="relative">
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none [&_svg]:w-4 [&_svg]:h-4">
                  <Icon name="tag" size={16} strokeWidth={1.8} />
                </span>
                <input
                  id="addr-label"
                  name="label"
                  autoComplete="off"
                  className={`${inputCls} pr-[42px]`}
                  value={addr.label}
                  onChange={onAddrChange}
                  placeholder="مثلاً: خانه، محل کار، انبار…"
                />
              </div>
            </div>

            {/* Full name */}
            <div className={fieldCls}>
              <label htmlFor="addr-name" className={labelCls}>
                نام و نام خانوادگی {reqSpan}
              </label>
              <div className="relative">
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none [&_svg]:w-4 [&_svg]:h-4">
                  <Icon name="user" size={16} strokeWidth={1.8} />
                </span>
                <input
                  id="addr-name"
                  name="name"
                  autoComplete="name"
                  className={`${inputCls} pr-[42px]`}
                  value={addr.name}
                  onChange={onAddrChange}
                  placeholder="نام گیرنده‌ی سفارش"
                />
              </div>
            </div>

            <div className={fieldCls}>
              <label htmlFor="addr-phone" className={labelCls}>
                شماره‌ی موبایل {reqSpan}
              </label>
              <div className="flex items-stretch [direction:ltr] border border-field rounded-sm overflow-hidden bg-bg transition-[border-color] duration-150 focus-within:border-ink">
                <span className="flex items-center px-[11px] text-[13px] font-mono text-muted bg-surface border-r border-rule whitespace-nowrap select-none shrink-0">
                  +98
                </span>
                <input
                  id="addr-phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  dir="ltr"
                  placeholder="۹۱۲۰۰۰۰۰۰۰"
                  value={toLocalPhone(addr.phone)}
                  onChange={handlePhoneChange}
                  maxLength={10}
                  className="flex-1 min-w-0 border-none outline-none bg-transparent px-[14px] py-3 text-[14px] text-ink [direction:ltr] [font-variant-numeric:tabular-nums] placeholder:text-muted placeholder:font-body placeholder:tracking-normal"
                />
              </div>
              {/^9\d{9}$/.test(addr.phone) && (
                <span className="flex items-center gap-1.5 text-[12px] text-ok -mt-0.5 [&_svg]:w-3 [&_svg]:h-3">
                  <Icon name="check" size={12} strokeWidth={2} />
                  شماره‌ی موبایل معتبر است
                </span>
              )}
            </div>

            {/* Province */}
            <div className={fieldCls}>
              <label htmlFor="addr-province" className={labelCls}>
                استان {reqSpan}
              </label>
              <select
                id="addr-province"
                autoComplete="address-level1"
                name="province"
                className={selectCls}
                style={{ backgroundImage: SELECT_BG }}
                value={addr.province}
                onChange={onAddrChange}
              >
                <option value="">انتخاب استان</option>
                {PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* City */}
            <div className={fieldCls}>
              <label htmlFor="addr-city" className={labelCls}>
                شهر {reqSpan}
              </label>
              <select
                id="addr-city"
                autoComplete="address-level2"
                name="city"
                className={selectCls}
                style={{ backgroundImage: SELECT_BG }}
                value={addr.city}
                onChange={onAddrChange}
                disabled={!addr.province}
              >
                <option value="">
                  {addr.province ? 'انتخاب شهر' : 'ابتدا استان را انتخاب کنید'}
                </option>
                {cityOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Street */}
            <div className={`${fieldCls} col-span-full`}>
              <label htmlFor="addr-street" className={labelCls}>
                آدرسِ دقیق {reqSpan}
              </label>
              <textarea
                id="addr-street"
                name="street"
                autoComplete="street-address"
                className={textareaCls}
                value={addr.street}
                onChange={onAddrChange}
                placeholder="خیابان، کوچه، پلاک، واحد"
              />
            </div>

            {/* Postal code */}
            <div className={fieldCls}>
              <label htmlFor="addr-postal" className={labelCls}>
                کد پستی {reqSpan}
                <span className={optCls}>(۱۰ رقم)</span>
              </label>
              <div className="relative">
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none [&_svg]:w-4 [&_svg]:h-4">
                  <Icon name="mail" size={16} strokeWidth={1.8} />
                </span>
                <input
                  id="addr-postal"
                  name="postal"
                  className={`${inputCls} pr-[42px]`}
                  value={addr.postal}
                  onChange={onAddrChange}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="بدون خط تیره"
                  maxLength={10}
                  dir="ltr"
                />
              </div>
            </div>
          </div>
        </>
      )}

      {/* Order notes */}
      <div className={`grid gap-[18px] ${mode === 'saved' ? 'mt-2' : 'mt-[18px]'}`}>
        <div className={fieldCls}>
          <label htmlFor="order-notes" className={labelCls}>
            یادداشتِ سفارش <span className={optCls}>(اختیاری)</span>
          </label>
          <textarea
            id="order-notes"
            className={textareaCls}
            value={orderNotes}
            onChange={(e) => onNotesChange(e.target.value.slice(0, 300))}
            placeholder="مثلاً: تماس قبل از تحویل، رنگ دلخواه بسته‌بندی…"
          />
          <div className="font-mono text-[12px] text-muted text-left mt-1">
            {toFa(orderNotes.length)} / ۳۰۰
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-between items-center gap-3.5 mt-7 pt-6 border-t border-rule max-[640px]:flex-col-reverse max-[640px]:items-stretch">
        {mode === 'new' && hasSaved ? (
          <label className="flex items-center gap-2.5 min-h-11 text-[13px] text-muted cursor-pointer select-none group">
            <span
              className={`w-[18px] h-[18px] rounded-xs border flex-shrink-0 grid place-items-center transition-all duration-150 [&_svg]:w-[10px] [&_svg]:h-[10px] ${saveDefault ? 'bg-ink border-ink text-bg' : 'bg-bg border-rule group-hover:border-ink-2'}`}
            >
              {saveDefault && <Icon name="check" size={12} strokeWidth={2.5} />}
            </span>
            <input
              type="checkbox"
              checked={saveDefault}
              onChange={(e) => onSaveDefaultChange(e.target.checked)}
              className="sr-only"
            />
            ذخیره به‌عنوان آدرس پیش‌فرض
          </label>
        ) : (
          <span />
        )}
        <button
          className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full font-medium text-sm tracking-[0.01em] bg-ink text-bg border-none cursor-pointer transition-[transform,background,color,border-color,opacity] duration-200 hover:enabled:-translate-y-px hover:enabled:bg-plum disabled:opacity-50 disabled:cursor-not-allowed max-[640px]:justify-center"
          disabled={addrMissing.length > 0 || savingEdit}
          aria-busy={savingEdit || undefined}
          aria-describedby={addrMissing.length > 0 ? 'addr-missing' : undefined}
          onClick={mode === 'edit' ? onSaveEdit : onNext}
        >
          {mode === 'edit' ? (savingEdit ? 'در حال ذخیره…' : 'ذخیره و ادامه') : 'ادامه — روش ارسال'}
          <Icon name="arrow-left" size={16} strokeWidth={1.8} />
        </button>
      </div>
      {editError && (
        <p
          className="mt-3 mb-0 text-[13px] text-sale text-left max-[640px]:text-center"
          role="alert"
        >
          {editError}
        </p>
      )}
      {addrMissing.length > 0 && (
        <p
          id="addr-missing"
          className="mt-3 mb-0 text-[13px] text-muted text-left max-[640px]:text-center"
          aria-live="polite"
        >
          {mode === 'saved'
            ? `این آدرس کامل نیست. «ویرایش» را بزنید و این موارد را کامل کنید: ${addrMissing.join('، ')}`
            : `برای ادامه، این موارد را کامل کنید: ${addrMissing.join('، ')}`}
        </p>
      )}
    </section>
  )
}

export default AddressStep
