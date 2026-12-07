import { useId, type FC, type ChangeEvent } from 'react'
import { formatToman, toFa, toLatinDigits } from '../../utils/format'
import Icon from '../icons/Icon'
import type { CouponState } from '../../types'
import type { ApiCoupon } from '../../api/order'

export interface PromoFieldsProps {
  couponState: CouponState
  couponError: string
  appliedCode: string
  appliedCoupon: ApiCoupon | null
  coupon: string
  loyaltyBalance: number
  loyaltyPointValue: number
  loyaltyPointsToUse: number
  /** Balance capped at what is left to pay after the coupon. */
  loyaltyMaxPoints: number
  loyaltyDiscount: number
  onLoyaltyPointsChange: (n: number) => void
  onCouponChange: (e: ChangeEvent<HTMLInputElement>) => void
  onApplyCoupon: () => void
  onRemoveCoupon: () => void
}

const inputCls =
  'flex-1 min-w-0 min-h-11 bg-bg border border-field rounded-sm px-3.5 py-[11px] text-[14.5px] text-ink font-body outline-none placeholder:text-muted placeholder:font-light transition-all focus:border-ink focus:bg-surface focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-ink)_8%,transparent)]'

/** Coupon code and loyalty points. Rendered in the summary on wide screens and inside the
 *  payment step on phones, where the summary sits below the Pay button. */
const PromoFields: FC<PromoFieldsProps> = ({
  couponState,
  couponError,
  appliedCode,
  appliedCoupon,
  coupon,
  loyaltyBalance,
  loyaltyPointValue,
  loyaltyPointsToUse,
  loyaltyMaxPoints,
  loyaltyDiscount,
  onLoyaltyPointsChange,
  onCouponChange,
  onApplyCoupon,
  onRemoveCoupon,
}) => {
  // Rendered twice (summary and payment step), so the error's id must be per instance.
  const errorId = `${useId()}-coupon-err`
  const checking = couponState === 'loading'
  return (
    <div className="flex flex-col gap-3.5">
      {loyaltyBalance > 0 && loyaltyPointValue > 0 && (
        <div className="px-3.5 py-3 bg-bg border border-rule rounded-sm">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="font-heading text-[13px] font-semibold flex items-center gap-1.5">
              <Icon name="star" size={13} strokeWidth={1.8} />
              امتیاز شما
            </span>
            <span className="font-mono text-[12px] text-copper bg-copper/10 px-2 py-[3px] rounded-full">
              {toFa(loyaltyBalance)} امتیاز دارید
            </span>
          </div>
          <div className="flex gap-2 items-center">
            <input
              className={`${inputCls} text-center`}
              type="text"
              inputMode="numeric"
              value={loyaltyPointsToUse ? toFa(loyaltyPointsToUse) : ''}
              onChange={(e) => {
                const n = Number(toLatinDigits(e.target.value).replace(/\D/g, '')) || 0
                onLoyaltyPointsChange(Math.max(0, Math.min(loyaltyMaxPoints, n)))
              }}
              placeholder="تعداد امتیاز"
              aria-label="تعداد امتیاز برای استفاده"
              dir={loyaltyPointsToUse ? 'ltr' : 'rtl'}
            />
            <button
              type="button"
              className="shrink-0 min-h-11 px-3.5 py-[11px] bg-bg-2 text-ink-2 text-[13px] rounded-sm border border-rule cursor-pointer hover:bg-bg hover:text-ink transition-colors whitespace-nowrap"
              onClick={() => onLoyaltyPointsChange(loyaltyMaxPoints)}
            >
              همه
            </button>
          </div>
          {loyaltyPointsToUse > 0 && (
            <p className="text-[13px] text-ok mt-1.5 mb-0 font-body">
              معادل {formatToman(loyaltyDiscount)} تخفیف
            </p>
          )}
        </div>
      )}

      <div>
        {couponState !== 'applied' ? (
          <div className="flex gap-2">
            <input
              className={`${inputCls}${couponState === 'error' ? ' border-sale focus:border-sale' : ''}`}
              value={coupon}
              onChange={onCouponChange}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !checking) onApplyCoupon()
              }}
              placeholder="کد تخفیف دارید؟"
              aria-label="کد تخفیف"
              aria-invalid={couponState === 'error'}
              aria-describedby={couponState === 'error' ? errorId : undefined}
              maxLength={20}
              // readOnly, not disabled: keeps keyboard focus in the field while the code is checked.
              readOnly={checking}
              aria-busy={checking || undefined}
              // Codes are Latin; the placeholder is Persian and reads right-to-left while empty.
              dir={coupon ? 'ltr' : 'rtl'}
            />
            <button
              type="button"
              className="min-h-11 px-5 py-[11px] bg-ink text-bg rounded-sm text-[13px] font-medium cursor-pointer hover:bg-plum transition-colors disabled:bg-bg-2 disabled:text-muted disabled:cursor-not-allowed"
              onClick={onApplyCoupon}
              disabled={checking || !coupon.trim()}
            >
              {checking ? '…' : 'اعمال'}
            </button>
          </div>
        ) : (
          <div className="px-3 py-[9px] bg-ok/10 border border-ok/25 rounded-sm flex items-center gap-2 text-[13px] text-ok">
            <Icon name="check" size={14} strokeWidth={2} />
            کد <span className="font-mono font-semibold">{appliedCode}</span> اعمال شد —{' '}
            {appliedCoupon?.discount_type === 'percentage'
              ? `${toFa(appliedCoupon.discount_value)}٪ تخفیف`
              : `${formatToman(Number(appliedCoupon?.discount_value ?? 0))} تخفیف`}
            <button
              type="button"
              className="mr-auto text-muted w-11 h-11 -my-2.5 -ml-2 rounded-full grid place-items-center cursor-pointer hover:bg-bg-2 hover:text-ink"
              onClick={onRemoveCoupon}
              aria-label="حذف کد"
            >
              <Icon name="x" size={12} strokeWidth={2} />
            </button>
          </div>
        )}
        {couponState === 'error' && (
          <p id={errorId} className="text-[12px] text-sale mt-1 mb-0" role="alert">
            {couponError || 'این کد نامعتبر است یا اعتبارش تمام شده است.'}
          </p>
        )}
      </div>
    </div>
  )
}

export default PromoFields
