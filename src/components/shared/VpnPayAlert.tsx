import { useEffect, useState, type FC } from 'react'
import Icon from '../icons/Icon'
import { useNetStore } from '../../store/netStore'

interface VpnPayAlertProps {
  /** `pay`: before the gateway (checkout). `retry`: after a failed or cancelled payment. */
  context?: 'pay' | 'retry'
  className?: string
}

/** Inline warning where a VPN actually breaks something: the bank gateway. */
const VpnPayAlert: FC<VpnPayAlertProps> = ({ context = 'pay', className = '' }) => {
  const status = useNetStore((s) => s.status)
  const check = useNetStore((s) => s.check)
  const [rechecking, setRechecking] = useState(false)
  const [fixed, setFixed] = useState(false)

  useEffect(() => {
    void check()
  }, [check])

  if (fixed) {
    return (
      <p
        role="status"
        className={`m-0 flex items-center gap-2.5 rounded-[var(--radius)] border border-ok/30 bg-ok/[.06] px-4 py-3 text-[14px] leading-[1.8] text-ink-2 ${className}`}
      >
        <Icon name="check" size={16} strokeWidth={2.2} className="text-ok shrink-0" />
        اتصال شما از ایران است؛ می‌توانید پرداخت کنید.
      </p>
    )
  }

  if (status !== 'abroad') return null

  const recheck = async () => {
    setRechecking(true)
    const next = await check(true)
    setRechecking(false)
    if (next !== 'abroad') setFixed(true)
  }

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-[var(--radius)] border border-copper/35 bg-copper/[.07] px-4 py-3.5 ${className}`}
    >
      <Icon name="globe" size={18} strokeWidth={1.9} className="text-copper shrink-0 mt-1" />
      <div className="flex-1 min-w-0">
        <p className="m-0 font-heading text-[14.5px] font-bold text-ink">
          {context === 'pay' ? 'پیش از پرداخت، فیلترشکن را خاموش کنید' : 'فیلترشکن روشن بود؟'}
        </p>
        <p className="m-0 mt-0.5 text-[13.5px] leading-[1.8] text-ink-2">
          {context === 'pay'
            ? 'درگاه‌های پرداخت بانکی ایران معمولاً با فیلترشکن (VPN) باز نمی‌شوند یا پرداخت را رد می‌کنند.'
            : 'درگاه‌های بانکی اغلب پرداخت با فیلترشکن را رد می‌کنند. آن را خاموش کنید و دوباره پرداخت کنید.'}
        </p>
        <button
          type="button"
          onClick={recheck}
          disabled={rechecking}
          aria-busy={rechecking || undefined}
          className="mt-2 min-h-11 px-4 -ms-1 rounded-full text-[13.5px] font-medium text-copper-dark underline underline-offset-4 disabled:opacity-60"
        >
          {rechecking ? 'در حال بررسی…' : 'خاموش کردم، بررسی کن'}
        </button>
      </div>
    </div>
  )
}

export default VpnPayAlert
