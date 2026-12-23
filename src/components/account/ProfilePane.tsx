import { type FC, useState, useRef } from 'react'
import { useAuthStore } from '../../store/authStore'
import { toFa, toLatinDigits, toLocalPhone } from '../../utils/format'
import type { UserProfile } from '../../types'
import DatePickerImport from 'react-multi-date-picker'
import DateObject from 'react-date-object'
import gregorian from 'react-date-object/calendars/gregorian'
import gregorian_en from 'react-date-object/locales/gregorian_en'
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

/** The picked calendar day as YYYY-MM-DD. Going through Date/toISOString shifts it by the
 *  timezone (a Tehran midnight is the previous day in UTC). */
function toGregorianDay(date: DateObject): string {
  return new DateObject(date).convert(gregorian, gregorian_en).format('YYYY-MM-DD')
}

/** The stored YYYY-MM-DD as a calendar day, without a UTC round-trip. */
function birthdateValue(ymd: string): DateObject | '' {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd)
  if (!m) return ''
  return new DateObject({ year: +m[1], month: +m[2], day: +m[3], calendar: gregorian })
}

const AVATAR_MAX_BYTES = 2 * 1024 * 1024
const AVATAR_TYPES = ['image/jpeg', 'image/png']

/** First and last name as the API stores them. A profile cached before the API had separate
 *  fields falls back to splitting the full name at the first space. */
function formFromProfile(profile: UserProfile | null) {
  const parts = profile?.name?.trim().split(/\s+/) ?? []
  const split = profile?.firstName === undefined && profile?.lastName === undefined
  return {
    name: split ? (parts[0] ?? '') : (profile?.firstName ?? ''),
    family: split ? parts.slice(1).join(' ') : (profile?.lastName ?? ''),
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
  // The profile often arrives after the pane opens (right after sign-in): refill the form
  // from it unless the shopper has already started editing.
  const [formBase, setFormBase] = useState(profile)
  if (profile !== formBase) {
    const untouched = JSON.stringify(form) === JSON.stringify(formFromProfile(formBase))
    setFormBase(profile)
    if (untouched) setForm(formFromProfile(profile))
  }
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [avatarLoading, setAvatarLoading] = useState(false)
  const [avatarError, setAvatarError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const nationalIdBad = form.nationalId !== '' && !/^\d{10}$/.test(form.nationalId)
  const nameMissing = !form.name.trim()
  const familyMissing = !form.family.trim()
  const [tried, setTried] = useState(false)

  const handleSave = () => {
    if (!profile) return
    const firstBad = nameMissing
      ? 'pf-name'
      : familyMissing
        ? 'pf-family'
        : nationalIdBad
          ? 'pf-national-id'
          : null
    if (firstBad) {
      setTried(true)
      document.getElementById(firstBad)?.focus()
      return
    }
    setSaveError('')
    setSaving(true)
    updateProfile({
      ...profile,
      name: `${form.name.trim()} ${form.family.trim()}`.trim(),
      firstName: form.name.trim(),
      lastName: form.family.trim(),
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
      .catch(() =>
        setSaveError('تغییرات ذخیره نشد. اتصال اینترنت خود را بررسی کنید و دوباره تلاش کنید.'),
      )
      .finally(() => setSaving(false))
  }

  const handleCancel = () => {
    setForm(formFromProfile(profile))
    setSaveError('')
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Clear the input so picking the same file again (after an error) still fires onChange.
    e.target.value = ''
    if (!file) return
    setAvatarError('')
    if (!AVATAR_TYPES.includes(file.type)) {
      setAvatarError('عکسی با فرمت JPG یا PNG انتخاب کنید.')
      return
    }
    if (file.size > AVATAR_MAX_BYTES) {
      setAvatarError('حجم عکس بیشتر از ۲ مگابایت است. عکس کوچک‌تری انتخاب کنید.')
      return
    }
    setAvatarLoading(true)
    uploadAvatar(file)
      .catch(() => setAvatarError('عکس بارگذاری نشد. دوباره تلاش کنید.'))
      .finally(() => setAvatarLoading(false))
  }

  const handleDeleteAvatar = () => {
    setAvatarError('')
    setAvatarLoading(true)
    deleteAvatar()
      .catch(() => setAvatarError('عکس حذف نشد. دوباره تلاش کنید.'))
      .finally(() => setAvatarLoading(false))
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
            اطلاعات شخصی
          </h2>
          <p className="m-0 mt-1.5 text-[13px] text-muted ms-11">
            این اطلاعات در فاکتورها و رسید تحویل سفارش درج می‌شود.
          </p>
        </div>
        <div className="flex items-center flex-wrap gap-[18px] px-7 max-[640px]:px-4 py-5 bg-surface-2 border-b border-rule">
          {profile?.avatarUrl ? (
            <img
              width={96}
              height={96}
              src={profile.avatarUrl}
              alt=""
              className={`${AVA_LG} object-cover`}
            />
          ) : (
            <span className={AVA_LG}>{firstLetter(profile?.name)}</span>
          )}
          <div className="flex-1 min-w-[180px]">
            <h3 className="font-heading text-sm font-semibold m-0">عکس پروفایل</h3>
            <p className="m-0 mt-0.5 text-[13px] text-ink-2">
              JPG یا PNG · حداکثر ۲ مگابایت · ۴۰۰×۴۰۰ پیکسل
            </p>
            {avatarError && (
              <p className="m-0 mt-1 text-[13px] text-sale" role="alert">
                {avatarError}
              </p>
            )}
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
              className={`${BTN_MUTE} ${BTN_SM} min-h-11`}
              disabled={avatarLoading}
              onClick={() => fileInputRef.current?.click()}
            >
              {avatarLoading ? 'در حال بارگذاری…' : 'بارگذاری عکس'}
            </button>
            {profile?.avatarUrl && (
              <button
                className={`${BTN_MUTE} ${BTN_SM} min-h-11 text-sale`}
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
                className={`${INPUT_CLS} ${tried && nameMissing ? 'border-sale' : ''}`}
                value={form.name}
                aria-required
                aria-invalid={(tried && nameMissing) || undefined}
                aria-describedby={tried && nameMissing ? 'pf-name-err' : undefined}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
              {tried && nameMissing && (
                <span id="pf-name-err" className="text-[12.5px] text-sale">
                  نام را بنویسید.
                </span>
              )}
            </div>
            <div className={F_FIELD}>
              <label htmlFor="pf-family" className={F_LABEL}>
                نام خانوادگی <span className="text-sale">*</span>
              </label>
              <input
                id="pf-family"
                autoComplete="family-name"
                className={`${INPUT_CLS} ${tried && familyMissing ? 'border-sale' : ''}`}
                value={form.family}
                aria-required
                aria-invalid={(tried && familyMissing) || undefined}
                aria-describedby={tried && familyMissing ? 'pf-family-err' : undefined}
                onChange={(e) => setForm((f) => ({ ...f, family: e.target.value }))}
              />
              {tried && familyMissing && (
                <span id="pf-family-err" className="text-[12.5px] text-sale">
                  نام خانوادگی را بنویسید.
                </span>
              )}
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
                تاریخ تولد{' '}
                <span className="ms-auto font-mono text-[12px] text-muted font-normal">
                  (اختیاری)
                </span>
              </label>
              <DatePicker
                calendar={persian}
                locale={persian_fa}
                value={birthdateValue(form.birthdate)}
                onChange={(date: DateObject | null) =>
                  setForm((f) => ({
                    ...f,
                    birthdate: date ? toGregorianDay(date) : '',
                  }))
                }
                inputClass={INPUT_CLS}
                className="lx-picker"
                id="pf-birth"
                containerStyle={{ width: '100%' }}
                maxDate={new Date()}
                format="YYYY/MM/DD"
                placeholder="انتخاب تاریخ تولد"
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
                کد ملی{' '}
                <span className="ms-auto font-mono text-[12px] text-muted font-normal">
                  (اختیاری، برای صدور فاکتور رسمی)
                </span>
              </label>
              <input
                id="pf-national-id"
                inputMode="numeric"
                autoComplete="off"
                dir={form.nationalId ? 'ltr' : 'rtl'}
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
          <span className="text-[13px] text-ink-2">
            {profile?.updatedAt &&
              `آخرین تغییر: ${new Date(profile.updatedAt).toLocaleDateString('fa-IR')}`}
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
