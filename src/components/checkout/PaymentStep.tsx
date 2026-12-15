import { type FC, type ReactNode } from 'react'
import Icon from '../icons/Icon'
import VpnPayAlert from '../shared/VpnPayAlert'
import { CircleCheck } from 'lucide-react'
import { formatToman } from '../../utils/format'
import { CLAIMS } from '../../data/claims'
import type { PaymentOption } from '../../data/checkout'
import type { PaymentGateway } from '../../types'

const PAY_LOGO_STYLE: Record<string, string> = {
  zp: 'bg-ok/15 text-ok',
  sep: 'bg-info/15 text-info',
  cod: 'bg-bg-2 text-ink-2',
  inst: 'bg-copper/15 text-copper',
  mock: 'bg-bg-2 text-ink-2',
}

interface PaymentStepProps {
  gateway: PaymentGateway
  availableOptions: PaymentOption[]
  /** No gateway could be loaded: paying is impossible right now. */
  gatewaysUnavailable?: boolean
  /** Something in the basket or delivery choice must be fixed first; Pay stays off. */
  blockedReason?: string
  /** Guest: Pay first confirms the phone number by SMS code, then goes to the gateway. */
  needsLogin?: boolean
  total: number
  paying?: boolean
  payError?: string
  /** Coupon and points fields, shown here only on phones. */
  promo?: ReactNode
  onSelectGateway: (id: PaymentGateway) => void
  onBack: () => void
  onPay: () => void
}

const PaymentStep: FC<PaymentStepProps> = ({
  gateway,
  availableOptions,
  gatewaysUnavailable = false,
  blockedReason,
  needsLogin = false,
  total,
  paying = false,
  payError,
  promo,
  onSelectGateway,
  onBack,
  onPay,
}) => (
  <section className="bg-surface rounded-[var(--radius)] border border-rule p-7 max-[640px]:p-5">
    {/* Pane header */}
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 mb-7 pb-5 border-b border-rule">
      <h2 className="t-h3 font-semibold m-0 flex items-center gap-3 whitespace-nowrap">
        <span className="w-8 h-8 rounded-full bg-bg-2 grid place-items-center text-copper shrink-0 [&_svg]:w-[18px] [&_svg]:h-[18px]">
          <Icon name="card" size={18} strokeWidth={1.8} />
        </span>
        درگاه پرداخت
      </h2>
      <span className="flex items-center gap-1.5 text-[13px] text-muted [&_svg]:w-3 [&_svg]:h-3 [&_svg]:text-ok">
        <Icon name="shield" size={14} strokeWidth={1.8} />
        همه پرداخت‌ها از طریق درگاه امن انجام می‌شود.
      </span>
    </div>

    <VpnPayAlert className="mb-4" />

    {gatewaysUnavailable && (
      <p
        className="m-0 mb-4 flex items-start gap-2.5 rounded-[var(--radius)] border border-sale/30 bg-sale/[.06] px-4 py-3 text-[14px] leading-[1.8] text-ink-2"
        role="alert"
      >
        <Icon name="info" size={16} className="text-sale shrink-0 mt-1" />
        درگاه پرداخت فعلاً در دسترس نیست. سبد خرید شما حفظ می‌شود. چند دقیقه دیگر این صفحه را دوباره
        باز کنید.
      </p>
    )}

    {/* Payment options */}
    <div
      className="grid grid-cols-2 gap-3 max-[1100px]:grid-cols-1"
      role="radiogroup"
      aria-label="درگاه پرداخت"
    >
      {availableOptions.map((p) => {
        const isOn = gateway === p.id
        return (
          <label
            key={p.id}
            className={`relative px-5 py-[18px] border rounded-[var(--radius)] cursor-pointer transition-all flex items-center gap-3.5 hover:border-ink-2 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink has-[:focus-visible]:ring-offset-1 ${
              isOn ? 'border-ink shadow-[0_0_0_1px_var(--ink)] bg-surface-2' : 'bg-bg border-rule'
            }`}
          >
            <input
              type="radio"
              name="payment-gateway"
              value={p.id}
              checked={isOn}
              onChange={() => onSelectGateway(p.id)}
              className="sr-only"
            />
            {/* Radio */}
            <span
              aria-hidden="true"
              className={`w-[20px] h-[20px] rounded-full border-[1.5px] bg-surface grid place-items-center shrink-0 transition-colors ${isOn ? 'border-ink' : 'border-field'}`}
            >
              <span
                className={`w-[9px] h-[9px] rounded-full bg-ink transition-transform duration-[var(--dur-fast)] ${isOn ? 'scale-100' : 'scale-0'}`}
              />
            </span>
            {/* Logo tile (the provider's own logo when there is a file, else a wordmark);
                decorative, the name is in the label. */}
            {p.logoSrc ? (
              <span
                aria-hidden="true"
                className="w-[76px] h-[42px] rounded-sm grid place-items-center shrink-0 bg-white border border-rule"
              >
                <img
                  src={p.logoSrc}
                  alt=""
                  width={26}
                  height={38}
                  className="h-[34px] w-auto"
                  decoding="async"
                />
              </span>
            ) : (
              <span
                aria-hidden="true"
                className={`w-[76px] h-[42px] px-1.5 rounded-sm grid place-items-center font-heading text-[13px] font-bold leading-none tracking-[-0.01em] whitespace-nowrap shrink-0 border border-current/15 ${PAY_LOGO_STYLE[p.logoClass] ?? 'bg-bg-2 text-ink-2'}`}
              >
                {p.logoText}
              </span>
            )}
            {/* Info */}
            <span className="flex-1 flex flex-col gap-0.5 min-w-0">
              <span className="font-heading text-[15px] font-semibold flex items-center gap-2.5">
                {p.name}
              </span>
              <span className="text-[13px] text-muted">{p.sub}</span>
            </span>
          </label>
        )
      })}
    </div>

    {/* Phones: the summary (and its coupon field) sits below this step. */}
    {promo && <div className="mt-[22px] min-[1100px]:hidden">{promo}</div>}

    {/* Trust badges */}
    <div className="grid grid-cols-4 gap-3 mt-[22px] pt-[22px] border-t border-rule max-[1100px]:grid-cols-2">
      {[
        {
          icon: <Icon name="shield" size={18} strokeWidth={1.8} />,
          title: 'پرداخت امن',
          sub: CLAIMS.securePay,
        },
        {
          icon: <Icon name="truck" size={18} strokeWidth={1.8} />,
          title: CLAIMS.tracking,
          sub: CLAIMS.carrierInsurance,
        },
        {
          icon: <CircleCheck size={18} strokeWidth={1.7} />,
          title: CLAIMS.material,
          sub: CLAIMS.testedShort,
        },
        {
          icon: <Icon name="refresh" size={18} strokeWidth={1.8} />,
          title: CLAIMS.returns,
          sub: 'بدون هزینه، در بسته‌بندی اصلی',
        },
      ].map(({ icon, title, sub }) => (
        <div key={title} className="flex items-start gap-2.5 text-[13px] text-ink-2 leading-[1.5]">
          <span className="w-8 h-8 rounded-full bg-surface-2 grid place-items-center text-copper shrink-0 [&_svg]:w-[15px] [&_svg]:h-[15px]">
            {icon}
          </span>
          <div>
            <strong className="font-heading text-[13px] font-semibold block text-ink">
              {title}
            </strong>
            {sub}
          </div>
        </div>
      ))}
    </div>

    {blockedReason && (
      <p
        className="mt-4 mb-0 flex items-start gap-2 text-[13px] leading-[1.8] text-sale"
        role="alert"
      >
        <Icon name="info" size={15} className="shrink-0 mt-1" />
        {blockedReason}
      </p>
    )}

    {payError && (
      <p className="mt-4 text-[13px] text-sale" role="alert">
        {payError}
      </p>
    )}

    {needsLogin && !payError && (
      <p className="mt-5 mb-0 flex items-start gap-2 text-[13px] leading-[1.8] text-ink-2">
        <Icon name="phone" size={15} className="text-copper-dark shrink-0 mt-1" />
        برای پرداخت، شماره موبایل خود را با کد پیامکی ۴ رقمی تأیید کنید. سپس سفارش در حساب شما ثبت
        می‌شود و به درگاه پرداخت می‌روید.
      </p>
    )}

    {/* Actions */}
    <div className="flex justify-between items-center gap-3.5 mt-7 pt-6 border-t border-rule max-[640px]:flex-col-reverse max-[640px]:items-stretch">
      <button
        className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full font-medium text-sm bg-bg-2 text-ink-2 border border-rule cursor-pointer transition-[transform,background,color,border-color,opacity] duration-[var(--dur-fast)] hover:enabled:-translate-y-px hover:enabled:bg-bg hover:enabled:text-ink hover:enabled:border-ink disabled:opacity-50 disabled:cursor-not-allowed max-[640px]:justify-center"
        onClick={onBack}
        disabled={paying}
      >
        <Icon name="arrow-right" size={16} strokeWidth={1.8} />
        ویرایش روش ارسال
      </button>
      <button
        className="inline-flex items-center gap-2.5 px-7 py-4 rounded-full font-medium text-sm bg-ink text-bg border-none cursor-pointer transition-[transform,background,opacity] duration-[var(--dur-fast)] hover:enabled:-translate-y-px hover:enabled:bg-plum disabled:opacity-60 disabled:cursor-not-allowed max-[640px]:justify-center"
        onClick={onPay}
        disabled={paying || gatewaysUnavailable || Boolean(blockedReason)}
        aria-busy={paying || undefined}
      >
        {paying ? 'در حال انتقال به درگاه…' : `پرداخت — ${formatToman(total)}`}
        {!paying && <Icon name="arrow-left" size={16} strokeWidth={1.8} />}
      </button>
    </div>
  </section>
)

export default PaymentStep
