import { type FC } from 'react'
import Icon from '../icons/Icon'
import { Calendar } from 'lucide-react'
import {
  formatNumber,
  formatSlot,
  formatToman,
  relativeDayLabel,
  toFa,
  UNIT_SPACE,
} from '../../utils/format'
import { GIFT_MESSAGE_MAX, GIFT_WRAP_PRICE } from '../../data/checkout'
import { SHIPPING_LABEL, type ShippingId, type ShippingOption } from '../../data/shipping'
import type { ApiDeliverySlot } from '../../api/order'

function formatPersianDate(isoDate: string): string {
  if (!isoDate) return ''
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(isoDate + 'T00:00:00'))
}

/** Earliest Tehran slot when Snapp Box applies, otherwise the countrywide window. */
function deliveryHint(options: ShippingOption[], slots: ApiDeliverySlot[]): string {
  const firstSlot = slots.find((d) => d.slots.length > 0)
  if (options.some((o) => o.id === 'snapp_box') && firstSlot) {
    return `زودترین تحویل در تهران: ${formatPersianDate(firstSlot.date)}`
  }
  return 'ارسال به سراسر کشور: ۲ تا ۴ روز کاری'
}

const CARRIER_LOGO: Record<ShippingId, string> = {
  snapp_box: '/shipping/snapp.webp',
  tipax: '/shipping/tipax.webp',
  post: '/shipping/post.webp',
}

interface ShippingStepProps {
  availableShipping: ShippingOption[]
  shipping: ShippingId | null
  snappDayIdx: number
  snappTimeIdx: number
  giftWrap: boolean
  giftMessage: string
  deliveryOptions: ApiDeliverySlot[]
  snappUnavailable?: boolean
  onSelectShipping: (id: ShippingId) => void
  onSnappDayChange: (i: number) => void
  onSnappTimeChange: (i: number) => void
  onGiftWrapToggle: () => void
  onGiftMessageChange: (text: string) => void
  shippingValid: boolean
  onBack: () => void
  onNext: () => void
}

const ShippingStep: FC<ShippingStepProps> = ({
  availableShipping,
  shipping,
  snappDayIdx,
  snappTimeIdx,
  giftWrap,
  giftMessage,
  deliveryOptions,
  snappUnavailable = false,
  onSelectShipping,
  onSnappDayChange,
  onSnappTimeChange,
  onGiftWrapToggle,
  onGiftMessageChange,
  shippingValid,
  onBack,
  onNext,
}) => (
  <section className="bg-surface rounded-[var(--radius)] border border-rule px-9 pt-9 pb-8 max-[640px]:px-5 max-[640px]:py-6">
    {/* Pane header */}
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 mb-7 pb-5 border-b border-rule">
      <h2 className="font-heading text-[22px] font-semibold m-0 leading-[1.2] flex items-center gap-3 whitespace-nowrap">
        <span className="w-8 h-8 rounded-full bg-bg-2 grid place-items-center text-copper shrink-0 [&_svg]:w-[18px] [&_svg]:h-[18px]">
          <Icon name="truck" size={18} strokeWidth={1.8} />
        </span>
        روش ارسال
      </h2>
      <span className="text-[13px] text-muted">
        {deliveryHint(availableShipping, deliveryOptions)}
      </span>
    </div>

    <p className="mt-0 mb-3 text-[13px] text-ink-2 leading-[1.8]">
      هزینه ارسال در همه روش‌ها پس‌کرایه است؛ آن را هنگام تحویل می‌پردازید.
    </p>

    {snappUnavailable && (
      <p
        className="mt-0 mb-3 flex items-start gap-2 text-[13px] text-ink-2 leading-[1.8]"
        role="status"
      >
        <Icon name="info" size={14} className="shrink-0 mt-1 text-muted" />
        اسنپ‌باکس فعلاً در دسترس نیست؛ سفارش‌های تهران با تیپاکس یا پست ارسال می‌شوند.
      </p>
    )}

    {/* Shipping options */}
    <div className="flex flex-col gap-3" role="radiogroup" aria-label="روش ارسال">
      {availableShipping.map((opt) => {
        const isOn = shipping === opt.id
        return (
          <div
            key={opt.id}
            className={`relative border rounded-[var(--radius)] bg-bg overflow-hidden transition-[border-color,box-shadow] hover:border-ink-2 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink has-[:focus-visible]:ring-offset-1 ${
              isOn ? 'border-ink shadow-[0_0_0_1px_var(--color-ink)]' : 'border-rule'
            }`}
          >
            {/* Header row */}
            <label className="grid grid-cols-[auto_1fr_auto_auto] max-sm:grid-cols-[auto_1fr_auto] gap-[18px] max-sm:gap-3 items-center px-[22px] max-sm:px-4 py-5 cursor-pointer">
              <input
                type="radio"
                name="shipping-method"
                value={opt.id}
                checked={isOn}
                onChange={() => onSelectShipping(opt.id)}
                className="sr-only"
              />
              {/* Radio */}
              <span
                aria-hidden="true"
                className={`w-[22px] h-[22px] rounded-full border-[1.5px] bg-surface grid place-items-center shrink-0 transition-colors ${isOn ? 'border-ink' : 'border-field'}`}
              >
                <span
                  className={`w-[10px] h-[10px] rounded-full bg-ink transition-transform duration-[var(--dur-fast)] ${isOn ? 'scale-100' : 'scale-0'}`}
                />
              </span>

              {/* Info */}
              <span className="flex flex-col gap-1 min-w-0">
                <span className="font-heading text-[16px] font-semibold leading-[1.2] flex items-center gap-2.5 flex-wrap">
                  {opt.name}
                  {opt.id === 'snapp_box' && (
                    <span className="px-2 py-0.5 bg-copper/12 text-copper rounded-xs text-[13px] font-medium ">
                      پرطرفدار
                    </span>
                  )}
                </span>
                {/* Carrier + ETA only: "countrywide" is said once, in the step header. */}
                <span className="text-[13px] text-muted leading-[1.55] flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-[5px] px-[9px] py-[3px] bg-surface-2 border border-rule rounded-full text-[12px] text-ink-2 [&_svg]:w-[11px] [&_svg]:h-[11px] [&_svg]:text-ink-2">
                    {opt.id === 'snapp_box' ? (
                      <Icon name="clock" size={12} strokeWidth={1.8} />
                    ) : (
                      <Calendar size={12} strokeWidth={1.8} />
                    )}
                    {opt.etaLabel}
                  </span>
                </span>
              </span>

              {/* Carrier logo; the name is already in the label, so it's decorative */}
              <span className="w-[84px] h-11 max-sm:w-14 max-sm:h-9 shrink-0 flex items-center justify-center overflow-hidden rounded-sm bg-white border border-rule px-2">
                <img
                  src={CARRIER_LOGO[opt.id]}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="max-h-8 max-sm:max-h-6 max-w-full object-contain"
                />
              </span>

              {/* Price: every method is paid to the courier on delivery */}
              <span className="text-[14px] font-medium text-ink-2 whitespace-nowrap max-sm:hidden">
                {SHIPPING_LABEL}
              </span>
            </label>

            {/* Snapp scheduler — shown only when selected */}
            {opt.id === 'snapp_box' && isOn && (
              <div className="bg-surface-2 px-[22px] py-[22px] border-t border-rule flex flex-col gap-[18px]">
                {/* Date row */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-heading text-[13px] font-semibold">تاریخ تحویل</span>
                    <span className="text-[12px] text-muted font-mono">
                      {formatPersianDate(deliveryOptions[snappDayIdx]?.date ?? '')}
                    </span>
                  </div>
                  <div className="flex gap-2 flex-wrap max-[640px]:flex-col">
                    {deliveryOptions.map((d, i) => (
                      <button
                        type="button"
                        aria-pressed={snappDayIdx === i}
                        key={d.date}
                        className={`flex-1 min-w-[120px] max-[640px]:min-w-0 px-3.5 py-3 border rounded-sm cursor-pointer transition-all flex flex-col gap-0.5 text-start ${
                          snappDayIdx === i
                            ? 'bg-ink text-bg border-ink'
                            : 'bg-bg border-rule hover:border-ink-2'
                        }`}
                        onClick={() => onSnappDayChange(i)}
                      >
                        <span className="font-heading text-[14px] font-semibold">
                          {relativeDayLabel(d.date)}
                        </span>
                        <span
                          className={`font-mono text-[12px] ${snappDayIdx === i ? 'text-bg/70' : 'text-muted'}`}
                        >
                          {formatPersianDate(d.date)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Time row */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-heading text-[13px] font-semibold">بازه‌ی زمانی</span>
                    <span className="text-[12px] text-muted font-mono">
                      پیک ۱۵ دقیقه پیش از تحویل با شما تماس می‌گیرد.
                    </span>
                  </div>
                  {(deliveryOptions[snappDayIdx]?.slots ?? []).length === 0 && (
                    <p className="m-0 text-[13px] text-ink-2 leading-[1.8]" role="status">
                      همه بازه‌های تحویل این روز پر شده‌اند. لطفاً روز دیگری را انتخاب کنید.
                    </p>
                  )}
                  <div className="flex gap-2 flex-wrap max-[640px]:flex-col">
                    {(deliveryOptions[snappDayIdx]?.slots ?? []).map((t, i) => (
                      <button
                        type="button"
                        aria-pressed={snappTimeIdx === i}
                        key={t.label}
                        className={`min-h-11 px-3.5 py-2.5 border rounded-sm text-[13px] font-mono transition-all cursor-pointer ${
                          snappTimeIdx === i
                            ? 'bg-ink text-bg border-ink'
                            : 'bg-bg border-rule hover:border-ink-2'
                        }`}
                        onClick={() => onSnappTimeChange(i)}
                      >
                        {formatSlot(t.label)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>

    {/* Gift wrap: a real checkbox so it works from the keyboard and screen readers. */}
    <div
      className={`mt-[18px] border rounded-sm transition-[border-color,background] ${
        giftWrap
          ? 'border-copper border-solid bg-copper/5'
          : 'border-rule border-dashed bg-bg hover:border-ink-2'
      }`}
    >
      <label className="px-[18px] py-4 flex items-center gap-3.5 cursor-pointer">
        <input
          type="checkbox"
          className="sr-only peer"
          checked={giftWrap}
          onChange={onGiftWrapToggle}
        />
        <span
          aria-hidden="true"
          className={`w-[38px] h-[38px] rounded-full grid place-items-center shrink-0 transition-colors ${
            giftWrap ? 'bg-copper text-bg' : 'bg-surface-2 text-copper'
          }`}
        >
          <Icon name="gift" size={18} strokeWidth={1.8} />
        </span>
        <span className="flex-1 flex flex-col gap-0.5">
          <span className="font-heading text-[14px] font-semibold">بسته‌بندی هدیه</span>
          <span className="text-[13px] text-muted">جعبه‌ی مخمل و کارت دست‌نویس با متن شما</span>
          <span className="sm:hidden text-[13px] font-semibold text-ink">
            {formatToman(GIFT_WRAP_PRICE)}
          </span>
        </span>
        <span className="max-sm:hidden font-heading text-[14px] font-semibold whitespace-nowrap">
          {formatNumber(GIFT_WRAP_PRICE)}
          <small className="text-[13px] font-normal text-muted">{UNIT_SPACE}تومان</small>
        </span>
        <span
          aria-hidden="true"
          className={`w-[22px] h-[22px] rounded-xs border-[1.5px] grid place-items-center transition-all peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-ink ${
            giftWrap
              ? 'bg-copper border-copper text-bg'
              : 'bg-surface border-field text-transparent'
          }`}
        >
          <Icon name="check" size={12} strokeWidth={2.5} />
        </span>
      </label>
      {giftWrap && (
        <div className="px-[18px] pb-4 flex flex-col gap-1.5">
          <label htmlFor="gift-message" className="text-[13px] text-ink-2">
            متن کارت <span className="text-muted">(اختیاری)</span>
          </label>
          <textarea
            id="gift-message"
            rows={3}
            maxLength={GIFT_MESSAGE_MAX}
            value={giftMessage}
            onChange={(e) => onGiftMessageChange(e.target.value)}
            placeholder="مثلاً: تولدت مبارک، با عشق"
            className="w-full resize-none bg-surface border border-field rounded-sm px-3.5 py-2.5 text-[14px] text-ink placeholder:text-muted focus:border-ink"
          />
          <span className="text-[12px] text-muted self-end [font-variant-numeric:tabular-nums]">
            {toFa(giftMessage.length)} / {toFa(GIFT_MESSAGE_MAX)}
          </span>
        </div>
      )}
    </div>

    {/* Actions */}
    <div className="flex justify-between items-center gap-3.5 mt-7 pt-6 border-t border-rule max-[640px]:flex-col-reverse max-[640px]:items-stretch">
      <button
        className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full font-medium text-sm bg-bg-2 text-ink-2 border border-rule cursor-pointer transition-[transform,background,color,border-color,opacity] duration-[var(--dur-fast)] hover:enabled:-translate-y-px hover:enabled:bg-bg hover:enabled:text-ink hover:enabled:border-ink disabled:opacity-50 disabled:cursor-not-allowed max-[640px]:justify-center"
        onClick={onBack}
      >
        <Icon name="arrow-right" size={16} strokeWidth={1.8} />
        ویرایش آدرس
      </button>
      <button
        className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full font-medium text-sm bg-ink text-bg border-none cursor-pointer transition-[transform,background,color,border-color,opacity] duration-[var(--dur-fast)] hover:enabled:-translate-y-px hover:enabled:bg-plum disabled:opacity-50 disabled:cursor-not-allowed max-[640px]:justify-center"
        disabled={!shippingValid}
        onClick={onNext}
      >
        ادامه به مرحله پرداخت
        <Icon name="arrow" size={16} strokeWidth={1.8} />
      </button>
    </div>
  </section>
)

export default ShippingStep
