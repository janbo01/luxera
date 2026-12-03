import { type FC, useState, useRef } from 'react'
import { useAuthStore } from '../../store/authStore'
import { toFa, toLatinDigits, toLocalPhone } from '../../utils/format'
import type { UserProfile } from '../../types'
import DatePickerImport from 'react-multi-date-picker'
import type { DateObject } from 'react-multi-date-picker'
import persian from 'react-date-object/calendars/persian'
import persian_fa from 'react-date-object/locales/persian_fa'
import {
  AVA_LG,
  BTN_MUTE,
  BTN_PRIMARY,
  BTN_SM,
  CARD,
  F_FIELD,
  F_LABEL,
  IC_SECT,
  INPUT_CLS,
  IcoCheck,
  IcoUser,
  SECTION_B,
  SECTION_H,
  SELECT_BG,
  SELECT_CLS,
  firstLetter,
} from './shared'

// react-multi-date-picker is CommonJS. Under Vite 8 the default import can arrive as the module
// object ({ default: Component }) instead of the component, which crashes the tab on render.
const DatePicker =
  (DatePickerImport as unknown as { default?: typeof DatePickerImport }).default ?? DatePickerImport

const GENDER_OPTIONS = [
  { value: 'female', label: 'زن' },
  { value: 'male', label: 'مرد' },
  { value: 'other', label: 'ترجیح می‌دهم نگویم' },
]

function formFromProfile(profile: UserProfile | null) {
  return {
    name: profile?.name?.split(' ')[0] ?? '',
    family: profile?.name?.split(' ').slice(1).join(' ') ?? '',
    email: profile?.email ?? '',
    phone: profile?.phone ?? '',
    birthdate: profile?.birthDate ?? '',
    gender: profile?.gender ?? '',
    nationalId: profile?.nationalId ?? '',
  }
}

const ProfilePane: FC = () => {
  const profile = useAuthStore((s) => s.profile)
  const updateProfile = useAuthStore((s) => s.updateProfile)
  const uploadAvatar = useAuthStore((s) => s.uploadAvatar)
  const deleteAvatar = useAuthStore((s) => s.deleteAvatar)
  const [form, setForm] = useState(() => formFromProfile(profile))
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [avatarLoading, setAvatarLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const nationalIdBad = form.nationalId !== '' && !/^\d{10}$/.test(form.nationalId)
  const [tried, setTried] = useState(false)

  const handleSave = () => {
    if (!profile) return
    if (nationalIdBad) {
      setTried(true)
      document.getElementById('pf-national-id')?.focus()
      return
    }
    setSaveError('')
    setSaving(true)
    updateProfile({
      ...profile,
      name: `${form.name} ${form.family}`.trim(),
      email: form.email.trim(),
      phone: form.phone,
      birthDate: form.birthdate,
      gender: form.gender,
      nationalId: form.nationalId,
    })
      .then(() => {
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
      })
      .catch(() => setSaveError('ذخیره انجام نشد. اتصال را بررسی کنید و دوباره تلاش کنید.'))
      .finally(() => setSaving(false))
  }

  const handleCancel = () => {
    setForm(formFromProfile(profile))
    setSaveError('')
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarLoading(true)
    uploadAvatar(file).finally(() => setAvatarLoading(false))
  }

  const handleDeleteAvatar = () => {
    setAvatarLoading(true)
    deleteAvatar().finally(() => setAvatarLoading(false))
  }

  return (
    <div className="flex flex-col gap-[18px]">
      {/* Personal info */}
      <div className={CARD}>
        <div className={SECTION_H}>
          <h2 className="font-heading text-[18px] font-semibold m-0 flex items-center gap-3">
            <span className={IC_SECT}>
              <IcoUser />
            </span>{' '}
            اطلاعاتِ شخصی
          </h2>
          <p className="m-0 mt-1.5 text-[13px] text-muted ms-11">
            این اطلاعات روی فاکتورها و رسیدِ تحویلِ سفارش استفاده می‌شود.
          </p>
        </div>
        <div className="flex items-center gap-[18px] px-7 py-5 bg-surface-2 border-b border-rule">
          {profile?.avatarUrl ? (
            <img src={profile.avatarUrl} alt="" className={`${AVA_LG} object-cover`} />
          ) : (
            <span className={AVA_LG}>{firstLetter(profile?.name)}</span>
          )}
          <div className="flex-1">
            <h3 className="font-heading text-sm font-semibold m-0">عکسِ پروفایل</h3>
            <p className="m-0 mt-0.5 text-[13px] text-muted">
              JPG یا PNG · حداکثر ۲ مگابایت · ۴۰۰×۴۰۰ پیکسل
            </p>
          </div>
          <div className="flex gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png"
              className="hidden"
              onChange={handleAvatarChange}
            />
            <button
              className={`${BTN_MUTE} ${BTN_SM}`}
              disabled={avatarLoading}
              onClick={() => fileInputRef.current?.click()}
            >
              {avatarLoading ? 'در حال بارگذاری…' : 'بارگذاریِ عکس'}
            </button>
            {profile?.avatarUrl && (
              <button
                className={`${BTN_MUTE} ${BTN_SM} text-sale`}
                disabled={avatarLoading}
                onClick={handleDeleteAvatar}
              >
                حذف
              </button>
            )}
          </div>
        </div>
        <div className={SECTION_B}>
          <div className="grid grid-cols-2 gap-[18px] max-sm:grid-cols-1">
            <div className={F_FIELD}>
              <label htmlFor="pf-name" className={F_LABEL}>
                نام <span className="text-sale">*</span>
              </label>
              <input
                id="pf-name"
                autoComplete="given-name"
                className={INPUT_CLS}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className={F_FIELD}>
              <label htmlFor="pf-family" className={F_LABEL}>
                نامِ خانوادگی <span className="text-sale">*</span>
              </label>
              <input
                id="pf-family"
                autoComplete="family-name"
                className={INPUT_CLS}
                value={form.family}
                onChange={(e) => setForm((f) => ({ ...f, family: e.target.value }))}
              />
            </div>
            <div className={F_FIELD}>
              <label htmlFor="pf-email" className={F_LABEL}>
                ایمیل{' '}
                <span className="ms-auto font-mono text-[12px] text-muted font-normal">
                  (اختیاری)
                </span>
              </label>
              <input
                id="pf-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                className={INPUT_CLS}
                dir="ltr"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div className={F_FIELD}>
              <label htmlFor="pf-phone" className={F_LABEL}>
                موبایل{' '}
                <span className="ms-auto inline-flex items-center gap-1 font-mono text-[12px] text-ok [&_svg]:w-[11px] [&_svg]:h-[11px]">
                  <IcoCheck />
                  تأیید شده
                </span>
              </label>
              <input
                id="pf-phone"
                className={INPUT_CLS}
                dir="ltr"
                value={form.phone ? toFa(`0${toLocalPhone(form.phone)}`) : ''}
                disabled
              />
            </div>
            <div className={F_FIELD}>
              <label htmlFor="pf-birth" className={F_LABEL}>
                تاریخِ تولد{' '}
                <span className="ms-auto font-mono text-[12px] text-muted font-normal">
                  (اختیاری)
                </span>
              </label>
              <DatePicker
                calendar={persian}
                locale={persian_fa}
                value={
                  form.birthdate
                    ? (() => {
                        const d = new Date(form.birthdate)
                        return isNaN(d.getTime()) ? '' : d
                      })()
                    : ''
                }
                onChange={(date: DateObject | null) =>
                  setForm((f) => ({
                    ...f,
                    birthdate: date ? date.toDate().toISOString().split('T')[0] : '',
                  }))
                }
                inputClass={INPUT_CLS}
                className="lx-picker"
                id="pf-birth"
                containerStyle={{ width: '100%' }}
                maxDate={new Date()}
                format="YYYY/MM/DD"
                placeholder="انتخاب تاریخِ تولد"
                calendarPosition="bottom-right"
                arrow={false}
              />
            </div>
            <div className={F_FIELD}>
              <label htmlFor="pf-gender" className={F_LABEL}>
                جنسیت{' '}
                <span className="ms-auto font-mono text-[12px] text-muted font-normal">
                  (اختیاری)
                </span>
              </label>
              <select
                id="pf-gender"
                className={SELECT_CLS}
                style={{ backgroundImage: SELECT_BG }}
                value={form.gender}
                onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}
              >
                <option value="">انتخاب کنید</option>
                {GENDER_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className={`${F_FIELD} col-span-full`}>
              <label htmlFor="pf-national-id" className={F_LABEL}>
                کدِ ملی{' '}
                <span className="ms-auto font-mono text-[12px] text-muted font-normal">
                  (اختیاری، برای صدورِ فاکتورِ رسمی)
                </span>
              </label>
              <input
                id="pf-national-id"
                inputMode="numeric"
                autoComplete="off"
                dir="ltr"
                className={`${INPUT_CLS} ${tried && nationalIdBad ? 'border-sale' : ''}`}
                placeholder="۱۰ رقم"
                value={toFa(form.nationalId)}
                aria-invalid={(tried && nationalIdBad) || undefined}
                aria-describedby={tried && nationalIdBad ? 'pf-national-id-err' : undefined}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    nationalId: toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 10),
                  }))
                }
              />
              {tried && nationalIdBad && (
                <span id="pf-national-id-err" className="text-[12.5px] text-sale">
                  کد ملی ۱۰ رقم است.
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="px-7 py-[18px] bg-surface-2 border-t border-rule flex justify-between items-center gap-3">
          <span className="text-[13px] text-muted">
            آخرین تغییر:{' '}
            {profile?.updatedAt ? new Date(profile.updatedAt).toLocaleDateString('fa-IR') : '—'}
          </span>
          <div className="flex gap-2">
            <button className={`${BTN_MUTE} ${BTN_SM} min-h-11`} onClick={handleCancel}>
              لغو
            </button>
            <button
              className={`${BTN_PRIMARY} ${BTN_SM} min-h-11`}
              onClick={handleSave}
              disabled={saving}
              aria-busy={saving || undefined}
            >
              {saving ? 'در حال ذخیره…' : saved ? 'ذخیره شد' : 'ذخیره‌ی تغییرات'}
            </button>
          </div>
        </div>
        {saveError && (
          <p className="m-0 px-7 pb-[18px] bg-surface-2 text-[13px] text-sale" role="alert">
            {saveError}
          </p>
        )}
      </div>
    </div>
  )
}

export default ProfilePane
