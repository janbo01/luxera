import { type FC, useState } from 'react'
import { useAuthStore } from '../../store/authStore'
import { toFa } from '../../utils/format'
import {
  BTN_MUTE,
  BTN_SM,
  CARD,
  IC_SECT,
  IcoCheck,
  IcoLock,
  IcoLogout,
  IcoPhone,
  SECTION_B,
  SECTION_H,
} from './shared'

const dateFmt = new Intl.DateTimeFormat('fa-IR', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Tehran',
})

/** Sign-in is by SMS code only: no password, 2FA or device list exists to manage here. */
const SecurityPane: FC = () => {
  const logout = useAuthStore((s) => s.logout)
  const phone = useAuthStore((s) => s.profile?.phone)
  const signedInAt = useAuthStore((s) => s.signedInAt)
  const [leaving, setLeaving] = useState(false)

  return (
    <div className={CARD}>
      <div className={SECTION_H}>
        <h2 className="font-heading text-[18px] font-semibold m-0 flex items-center gap-3">
          <span className={IC_SECT}>
            <IcoLock />
          </span>{' '}
          ورود و دستگاه‌ها
        </h2>
        <p className="m-0 mt-1.5 text-[13px] text-muted ms-11 leading-[1.8]">
          برای ورود به لوکسرا فقط به کد پیامکی نیاز دارید؛ حساب شما رمز عبور ندارد.
        </p>
      </div>
      <div className={SECTION_B}>
        <div className="flex items-start gap-3.5">
          <span className="w-[34px] h-[34px] rounded-full bg-bg-2 grid place-items-center text-copper shrink-0 [&_svg]:w-[15px] [&_svg]:h-[15px]">
            <IcoPhone />
          </span>
          <div className="flex-1 min-w-0">
            <h3 className="font-heading text-[13px] font-semibold m-0">شماره‌ی موبایل</h3>
            <p className="m-0 mt-0.5 text-[14px] text-ink flex items-center gap-2 flex-wrap">
              <bdi dir="ltr" className="[font-feature-settings:'tnum']">
                {phone ? toFa(phone) : '—'}
              </bdi>
              {phone && (
                <span className="inline-flex items-center gap-1 text-[12px] text-ok [&_svg]:w-[11px] [&_svg]:h-[11px]">
                  <IcoCheck />
                  تأییدشده با کد پیامکی
                </span>
              )}
            </p>
          </div>
        </div>
      </div>
      <div className="px-7 py-[18px] bg-surface-2 border-t border-rule flex justify-between items-center gap-3 flex-wrap max-[640px]:px-4">
        <span className="text-[13px] text-muted">
          {signedInAt
            ? `زمان ورود با این دستگاه: ${dateFmt.format(new Date(signedInAt))}`
            : 'با این دستگاه وارد حساب شده‌اید.'}
        </span>
        <button
          className={`${BTN_MUTE} ${BTN_SM} min-h-11 text-sale [&_svg]:w-[14px] [&_svg]:h-[14px]`}
          disabled={leaving}
          onClick={() => {
            setLeaving(true)
            void logout()
          }}
        >
          <IcoLogout /> خروج از این دستگاه
        </button>
      </div>
    </div>
  )
}

export default SecurityPane
