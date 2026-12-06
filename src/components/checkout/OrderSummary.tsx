import { type FC, type ReactNode } from 'react'
import { Illustration } from '../../illustrations'
import { formatNumber, formatToman, toFa, UNIT_SPACE } from '../../utils/format'
import { imgUrl } from '../../utils/cdnImage'
import { variantLabel } from '../../utils/variant'
import Icon from '../icons/Icon'
import { useCartStore } from '../../store/cartStore'
import CartLineNotice from '../cart/CartLineNotice'
import { GIFT_WRAP_PRICE } from '../../data/checkout'
import { CLAIMS } from '../../data/claims'
import { SHIPPING_LABEL, SHIPPING_NOTE, type ShippingOption } from '../../data/shipping'
import type { CartItem, CheckoutStep } from '../../types'

interface OrderSummaryProps {
  items: CartItem[]
  step: CheckoutStep
  subtotal: number
  selectedShipping: ShippingOption | undefined
  snappDate: string
  snappTime: string
  giftWrap: boolean
  couponDiscount: number
  loyaltyDiscount: number
  total: number
  addrName: string
  addrCity: string
  addrProvince: string
  addrStreet: string
  /** Coupon and points fields; hidden here on phones, where the payment step shows them. */
  promo: ReactNode
  onGoStep: (n: CheckoutStep) => void
}

const PERKS = [CLAIMS.tracking, CLAIMS.returns, CLAIMS.material]

const OrderSummary: FC<OrderSummaryProps> = ({
  items,
  step,
  subtotal,
  selectedShipping,
  snappDate,
  snappTime,
  giftWrap,
  couponDiscount,
  loyaltyDiscount,
  total,
  addrName,
  addrCity,
  addrProvince,
  addrStreet,
  promo,
  onGoStep,
}) => {
  const lineNotes = useCartStore((s) => s.lineNotes)
  return (
    <aside className="sticky top-[98px] self-start flex flex-col gap-3.5 max-[1100px]:static max-[1100px]:top-0">
      <div className="bg-surface rounded-[var(--radius)] border border-rule overflow-hidden">
        {/* Gradient band */}
        <div className="h-[5px] bg-[linear-gradient(90deg,var(--copper)_0%,var(--copper)_40%,var(--gold)_100%)]" />

        <div className="px-6 pt-6 pb-[22px]">
          {/* Header */}
          <div className="flex items-center justify-between gap-2.5 mb-[18px] pb-4 border-b border-rule">
            <h3 className="font-heading text-[16px] font-semibold m-0 flex items-center gap-2.5">
              خلاصه‌ی سفارش
              <span className="font-body text-[12.5px] font-normal bg-bg-2 text-ink px-[9px] py-1 rounded-full">
                {toFa(items.reduce((n, it) => n + it.qty, 0))} قطعه
              </span>
            </h3>
            <button
              type="button"
              className="min-h-11 text-[12.5px] text-copper-dark underline underline-offset-4 transition-colors duration-[var(--dur-fast)] hover:text-plum"
              onClick={() => useCartStore.getState().openCart()}
            >
              ویرایش سبد
            </button>
          </div>

          {/* Line items */}
          <ul className="flex flex-col gap-3.5 m-0 p-0 list-none">
            {items.map((item) => (
              <li key={item.key} className="grid grid-cols-[56px_1fr_auto] gap-3 items-center">
                <a
                  href={`/product/${item.slug ?? item.id}`}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="w-14 h-14 rounded-sm bg-plate grid place-items-center text-ink-2 relative shrink-0 [&_svg]:w-[30px] [&_svg]:h-[30px] [&_svg]:stroke-[1]"
                >
                  <span className="absolute -top-1.5 -left-1.5 z-[1] min-w-5 h-5 rounded-sm bg-ink text-bg text-[12px] font-semibold grid place-items-center px-[5px] border-2 border-surface">
                    {toFa(item.qty)}
                  </span>
                  {item.imageUrl ? (
                    <img
                      src={imgUrl(item.imageUrl, 112, 112)}
                      alt=""
                      width={56}
                      height={56}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover rounded-sm"
                    />
                  ) : (
                    <Illustration name={item.illus} />
                  )}
                </a>
                <div className="min-w-0">
                  <a
                    href={`/product/${item.slug ?? item.id}`}
                    className="font-heading text-[13px] font-semibold leading-[1.4] line-clamp-2 text-ink hover:underline underline-offset-4"
                  >
                    {item.fa}
                  </a>
                  {variantLabel(item.variant) && (
                    <div className="text-[12px] text-muted mt-0.5">
                      {variantLabel(item.variant)}
                    </div>
                  )}
                  {item.qty > 1 && (
                    <div className="text-[12px] text-muted mt-0.5 [font-variant-numeric:tabular-nums]">
                      {toFa(item.qty)} × {formatToman(item.price)}
                    </div>
                  )}
                  <CartLineNotice
                    note={lineNotes[item.key]}
                    price={item.price}
                    className="mt-0.5"
                  />
                </div>
                <div className="font-heading text-[13px] font-semibold text-left whitespace-nowrap [font-variant-numeric:tabular-nums]">
                  {formatToman(item.price * item.qty)}
                </div>
              </li>
            ))}
          </ul>

          {/* Totals */}
          <div className="mt-[18px] pt-[18px] border-t border-dashed border-rule flex flex-col gap-2.5">
            <div className="flex justify-between items-center text-[13px] text-ink-2">
              <span>جمع قیمت کالاها</span>
              <span className="font-body text-ink">{formatToman(subtotal)}</span>
            </div>
            <div className="flex justify-between items-center gap-3 text-[13px] text-ink-2">
              <span className="shrink-0">هزینه‌ی ارسال</span>
              <span className="font-body text-ink text-left">
                {SHIPPING_LABEL}
                <span className="block text-[12px] text-muted">{SHIPPING_NOTE}</span>
              </span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between items-center text-[13px] text-ink-2">
                <span>تخفیف با کد</span>
                <span className="font-body text-ok">−{formatToman(couponDiscount)}</span>
              </div>
            )}
            {loyaltyDiscount > 0 && (
              <div className="flex justify-between items-center text-[13px] text-ink-2">
                <span>تخفیف با امتیاز</span>
                <span className="font-body text-ok">−{formatToman(loyaltyDiscount)}</span>
              </div>
            )}
            {giftWrap && (
              <div className="flex justify-between items-center text-[13px] text-ink-2">
                <span>بسته‌بندی هدیه</span>
                <span className="font-body text-ink">{formatToman(GIFT_WRAP_PRICE)}</span>
              </div>
            )}
          </div>

          {/* ETA chip */}
          {step >= 1 && selectedShipping && (
            <div className="mt-3 px-3.5 py-3 bg-bg border border-rule rounded-sm flex items-center gap-3 text-[13px]">
              <span className="w-8 h-8 rounded-sm bg-surface-2 grid place-items-center text-copper shrink-0 [&_svg]:w-[15px] [&_svg]:h-[15px]">
                <Icon name="clock" size={14} strokeWidth={1.7} />
              </span>
              <div className="flex flex-col gap-[1px] flex-1">
                <span className="text-[13px] text-muted">زمان تقریبی تحویل</span>
                <span className="font-heading text-[13px] font-semibold">
                  {selectedShipping.id === 'snapp_box'
                    ? `${snappDate} · ${snappTime}`
                    : selectedShipping.etaLabel}
                </span>
              </div>
              <button
                type="button"
                className="min-h-11 px-1 text-[13px] text-copper font-body cursor-pointer hover:underline hover:underline-offset-[3px]"
                onClick={() => onGoStep(1)}
              >
                تغییر
              </button>
            </div>
          )}

          {/* Address chip */}
          {step >= 1 && addrCity && (
            <div className="mt-2.5 p-3.5 bg-bg border border-rule rounded-sm flex gap-3 items-start text-[13px] text-ink-2 leading-[1.6]">
              <span className="w-[30px] h-[30px] rounded-full bg-surface-2 grid place-items-center text-copper shrink-0 [&_svg]:w-3.5 [&_svg]:h-3.5">
                <Icon name="location" size={14} strokeWidth={1.8} />
              </span>
              <div className="flex-1 flex flex-col gap-[1px]">
                <span className="text-[13px] text-muted ">آدرس تحویل</span>
                {addrName && (
                  <span className="text-ink-2">
                    <strong className="font-heading font-semibold text-ink">{addrName}</strong>
                  </span>
                )}
                <span className="text-[13px] text-muted">
                  {addrProvince}، {addrCity}
                  {addrStreet ? `، ${addrStreet.slice(0, 40)}` : ''}
                </span>
                <button
                  type="button"
                  className="text-[13px] text-copper self-start mt-0.5 min-h-11 cursor-pointer hover:underline"
                  onClick={() => onGoStep(0)}
                >
                  ویرایش
                </button>
              </div>
            </div>
          )}

          {/* Grand total: only "payable" once every cost is known. */}
          <div className="mt-[18px] pt-[18px] border-t border-ink flex justify-between items-baseline gap-2.5">
            <span className="font-heading text-[15px] font-semibold">قابل پرداخت</span>
            <span className="font-heading text-[22px] font-bold text-ink whitespace-nowrap [font-variant-numeric:tabular-nums]">
              {formatNumber(total)}
              <small className="font-body text-[13px] font-normal text-muted">
                {UNIT_SPACE}تومان
              </small>
            </span>
          </div>

          <div className="mt-3.5 max-[1100px]:hidden">{promo}</div>

          {/* Perks */}
          <div className="mt-3.5 pt-3.5 border-t border-dashed border-rule flex flex-col gap-2 text-[13px] text-muted">
            {PERKS.map((text) => (
              <span
                key={text}
                className="inline-flex items-center gap-2 [&_svg]:w-[13px] [&_svg]:h-[13px] [&_svg]:text-ok [&_svg]:shrink-0"
              >
                <Icon name="check" size={12} strokeWidth={2} />
                {text}
              </span>
            ))}
          </div>
        </div>
      </div>
    </aside>
  )
}

export default OrderSummary
