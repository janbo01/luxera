import { usePageMeta } from '../../hooks/usePageMeta'
import { useEffect, useRef, useState, type FC, type SyntheticEvent } from 'react'
import { BTN_CLS } from '../../components/ui/Button'
import { useSettingsStore } from '../../store/settingsStore'
import type { SocialSettings } from '../../lib/ssr'
import { sendContactMessage } from '../../api/store'
import { HttpError } from '../../api/client'
import PageHeader from '../../components/shared/PageHeader'
import { groupPhone, toLatinDigits } from '../../utils/format'
import Icon from '../../components/icons/Icon'

/** Used when the admin has not set a support number in store settings. */
const FALLBACK_PHONE = '+989128494308'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const WHATSAPP_GREETING = 'سلام، از سایت لوکسرا پیام می‌دهم.'

const telHref = (phone: string) => `tel:${toLatinDigits(phone).replace(/[^\d+]/g, '')}`

/** wa.me wants the number in international form without the plus. */
function waNumber(raw: string): string {
  const d = toLatinDigits(raw).replace(/\D/g, '')
  if (d.startsWith('98')) return d
  if (d.startsWith('0')) return `98${d.slice(1)}`
  return `98${d}`
}

const SUBJECTS = [
  'سوال درباره‌ی محصول',
  'پیگیری سفارش',
  'بازگشت و تعویض',
  'همکاری با ما',
  'سایر موارد',
]

const FIELD = 'flex flex-col gap-[7px]'
const LABEL = 'text-[14px] font-medium text-ink'
const INPUT =
  'font-body text-[15px] text-ink bg-surface border rounded-sm px-3.5 py-[11px] outline-none transition-[border-color] focus:border-ink resize-y appearance-none'
const fieldEdge = (bad: boolean) => (bad ? 'border-sale' : 'border-field')

type ContactErrors = { name?: string; phone?: string; message?: string }

interface ContactPageProps {
  /** Store settings from SSR. The settings store only fills on the client, so without
   *  these the social links and phone appeared after hydration and pushed the page. */
  initialSettings?: SocialSettings
}

const ContactPage: FC<ContactPageProps> = ({ initialSettings }) => {
  usePageMeta({
    title: 'تماس با لوکسرا و پشتیبانی فروشگاه',
    description: 'با تیم پشتیبانی لوکسرا از طریق واتس‌اپ، تماس تلفنی یا فرم تماس در ارتباط باشید.',
  })

  const instagramUrl = useSettingsStore((s) => s.instagram_url) || initialSettings?.instagram_url
  const whatsappRaw =
    useSettingsStore((s) => s.whatsapp_number) || initialSettings?.whatsapp_number || ''
  const baleLink = useSettingsStore((s) => s.bale_link) || initialSettings?.bale_link
  const supportPhone =
    useSettingsStore((s) => s.support_phone) || initialSettings?.support_phone || FALLBACK_PHONE
  const supportLandline =
    useSettingsStore((s) => s.support_landline) || initialSettings?.support_landline || ''
  const supportEmail =
    useSettingsStore((s) => s.support_email) || initialSettings?.support_email || ''

  // The support mobile answers on WhatsApp when no separate WhatsApp number is set.
  const whatsappUrl = `https://wa.me/${waNumber(whatsappRaw || supportPhone)}?text=${encodeURIComponent(WHATSAPP_GREETING)}`

  const socialLinks = [
    { label: 'اینستاگرام', href: instagramUrl },
    { label: 'بله', href: baleLink },
  ].filter((s) => s.href)

  const [form, setForm] = useState({ name: '', phone: '', subject: SUBJECTS[0], message: '' })
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<ContactErrors>({})
  const nameRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const messageRef = useRef<HTMLTextAreaElement>(null)
  // The form is swapped for the confirmation; move focus there so it isn't dropped on <body>
  // and the result is read out.
  const successRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (submitted) successRef.current?.focus()
  }, [submitted])

  const handleSubmit = async (e: SyntheticEvent) => {
    e.preventDefault()
    const contact = toLatinDigits(form.phone.trim())
    const isEmail = EMAIL_RE.test(contact)
    const digits = contact.replace(/\D/g, '')
    const next: ContactErrors = {}
    if (!form.name.trim()) next.name = 'نام را بنویسید.'
    if (!isEmail && digits.length < 10) {
      next.phone = 'یک شماره‌ی تلفن یا ایمیل معتبر بنویسید تا بتوانیم پاسخ بدهیم.'
    }
    if (!form.message.trim()) next.message = 'متن پیام را بنویسید.'
    setFieldErrors(next)
    const first = next.name ? nameRef : next.phone ? phoneRef : next.message ? messageRef : null
    if (first) {
      first.current?.focus()
      return
    }
    setError('')
    setSubmitting(true)
    try {
      await sendContactMessage({
        name: form.name.trim(),
        phone: isEmail ? undefined : digits,
        email: isEmail ? contact : undefined,
        subject: form.subject,
        message: form.message.trim(),
      })
      setSubmitted(true)
    } catch (err) {
      setError(
        err instanceof HttpError && err.status === 429
          ? 'پیام‌های زیادی فرستاده‌اید. کمی بعد دوباره امتحان کنید یا تماس بگیرید.'
          : 'پیام ارسال نشد. دوباره امتحان کنید یا با شماره‌ی بالا تماس بگیرید.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const set =
    (field: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setForm((f) => ({ ...f, [field]: e.target.value }))
      if (field === 'name' || field === 'phone' || field === 'message') {
        setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev))
      }
    }

  return (
    <div className="max-w-[1480px] mx-auto px-[clamp(20px,4vw,56px)] pb-12">
      <div className="-mx-[clamp(20px,4vw,56px)] mb-6 border-b border-rule">
        <PageHeader
          crumbs={[{ label: 'تماس با ما' }]}
          title="تماس با لوکسرا"
          description="سوال دارید؟ در واتس‌اپ پیام بدهید، تماس بگیرید یا فرم زیر را بفرستید؛ تیم لوکسرا پاسخ می‌دهد."
        />
      </div>

      <nav aria-label="پرسش‌های پرتکرار" className="flex flex-wrap gap-2 mb-12">
        {[
          ['/faq#delivery', 'زمان ارسال'],
          ['/shipping#returns', 'بازگشت کالا'],
          ['/faq#size', 'راهنمای سایز'],
        ].map(([to, label]) => (
          <a
            key={to}
            href={to}
            className="inline-flex items-center min-h-11 px-4 rounded-full border border-rule bg-surface text-[14px] text-ink-2 hover:border-ink hover:text-ink"
          >
            {label}
          </a>
        ))}
      </nav>

      <div className="grid grid-cols-[1fr_1.4fr] gap-16 items-start mb-20 max-[900px]:grid-cols-1 max-[900px]:gap-12">
        {/* Info column */}
        <aside className="flex flex-col">
          <div className="py-6 border-b border-rule first:pt-0">
            <p className="text-[13px] text-muted m-0 mb-3">
              سریع‌ترین راه: واتس‌اپ، ۱۰ تا ۲۲ روزانه
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${BTN_CLS} w-full justify-center`}
            >
              <Icon name="whatsapp" size={18} />
              پیام در واتس‌اپ
            </a>
          </div>
          <div className="py-6 border-b border-rule">
            <p className="text-[13px] text-muted m-0 mb-2.5">تلفن</p>
            <a
              href={telHref(supportPhone)}
              className="flex items-center gap-2 min-h-11 text-[16px] font-medium text-ink transition-colors hover:text-plum"
            >
              <Icon name="phone" size={16} className="text-muted" />
              <bdi dir="ltr">{groupPhone(supportPhone)}</bdi>
              <span className="text-[13px] font-normal text-muted">موبایل</span>
            </a>
            {supportLandline && (
              <a
                href={telHref(supportLandline)}
                className="flex items-center gap-2 min-h-11 text-[16px] font-medium text-ink transition-colors hover:text-plum"
              >
                <Icon name="office" size={16} className="text-muted" />
                <bdi dir="ltr">{groupPhone(supportLandline)}</bdi>
                <span className="text-[13px] font-normal text-muted">ثابت</span>
              </a>
            )}
          </div>
          {supportEmail && (
            <div className="py-6 border-b border-rule">
              <p className="text-[13px] text-muted m-0 mb-2.5">ایمیل</p>
              <a
                href={`mailto:${supportEmail}`}
                dir="ltr"
                className="inline-flex items-center min-h-11 text-[16px] font-medium text-ink transition-colors hover:text-plum"
              >
                {supportEmail}
              </a>
            </div>
          )}
          {socialLinks.length > 0 && (
            <div className="py-6 border-b border-rule">
              <p className="text-[13px] text-muted m-0 mb-2.5">شبکه‌های اجتماعی</p>
              <div className="flex gap-2.5 flex-wrap mt-2">
                {socialLinks.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${s.label} لوکسرا`}
                    className="inline-flex items-center min-h-11 px-5 rounded-full border border-rule bg-surface text-[14px] text-ink-2 transition-colors hover:border-ink hover:bg-ink hover:text-bg"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Form column */}
        <div className="sticky top-[120px] max-[900px]:static">
          {submitted ? (
            <div className="flex flex-col items-center text-center py-14 px-6 gap-4 border border-rule animate-rise">
              <div
                className="w-14 h-14 bg-plum text-bg text-[22px] flex items-center justify-center rounded-full"
                aria-hidden="true"
              >
                ✓
              </div>
              <h2
                ref={successRef}
                tabIndex={-1}
                className="font-heading font-bold text-[21px] m-0 text-ink focus:outline-none"
              >
                پیام شما ارسال شد
              </h2>
              <p className="text-sm text-muted m-0">
                پیام به دست تیم لوکسرا رسید. با همان تلفن یا ایمیلی که نوشتید پاسخ می‌دهیم.
              </p>
              <button
                className={BTN_CLS}
                onClick={() => {
                  setSubmitted(false)
                  setForm({ name: '', phone: '', subject: SUBJECTS[0], message: '' })
                  requestAnimationFrame(() => nameRef.current?.focus())
                }}
              >
                ارسال پیام جدید
              </button>
            </div>
          ) : (
            <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
              <h2 className="font-heading font-bold text-[26px] text-ink m-0 mb-7">ارسال پیام</h2>

              <div className="grid grid-cols-2 gap-4 max-[640px]:grid-cols-1">
                <div className={FIELD}>
                  <label htmlFor="cf-name" className={LABEL}>
                    نام و نام خانوادگی
                  </label>
                  <input
                    ref={nameRef}
                    id="cf-name"
                    type="text"
                    value={form.name}
                    onChange={set('name')}
                    autoComplete="name"
                    required
                    aria-invalid={fieldErrors.name ? true : undefined}
                    aria-describedby={fieldErrors.name ? 'cf-name-err' : undefined}
                    className={`${INPUT} ${fieldEdge(!!fieldErrors.name)}`}
                  />
                  {fieldErrors.name ? (
                    <span id="cf-name-err" className="text-[13px] text-sale leading-[1.6]">
                      {fieldErrors.name}
                    </span>
                  ) : null}
                </div>
                <div className={FIELD}>
                  <label htmlFor="cf-phone" className={LABEL}>
                    تلفن یا ایمیل
                  </label>
                  <input
                    ref={phoneRef}
                    id="cf-phone"
                    type="text"
                    dir="auto"
                    value={form.phone}
                    onChange={set('phone')}
                    placeholder="برای پاسخ‌دادن به شما"
                    autoComplete="tel"
                    required
                    aria-invalid={fieldErrors.phone ? true : undefined}
                    aria-describedby={fieldErrors.phone ? 'cf-phone-err' : undefined}
                    className={`${INPUT} ${fieldEdge(!!fieldErrors.phone)}`}
                  />
                  {fieldErrors.phone ? (
                    <span id="cf-phone-err" className="text-[13px] text-sale leading-[1.6]">
                      {fieldErrors.phone}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className={FIELD}>
                <label htmlFor="cf-subject" className={LABEL}>
                  موضوع
                </label>
                <select
                  id="cf-subject"
                  value={form.subject}
                  onChange={set('subject')}
                  className={`${INPUT} border-field cursor-pointer bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%238E667E' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")] bg-no-repeat bg-[left_14px_center] pe-9`}
                >
                  {SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className={FIELD}>
                <label htmlFor="cf-message" className={LABEL}>
                  پیام
                </label>
                <textarea
                  ref={messageRef}
                  id="cf-message"
                  value={form.message}
                  onChange={set('message')}
                  placeholder="جزئیات سوال یا درخواست خود را بنویسید..."
                  rows={6}
                  maxLength={3000}
                  required
                  aria-invalid={fieldErrors.message ? true : undefined}
                  aria-describedby={fieldErrors.message ? 'cf-message-err' : undefined}
                  className={`${INPUT} ${fieldEdge(!!fieldErrors.message)}`}
                />
                {fieldErrors.message ? (
                  <span id="cf-message-err" className="text-[13px] text-sale leading-[1.6]">
                    {fieldErrors.message}
                  </span>
                ) : null}
              </div>

              {error && (
                <p role="alert" className="m-0 text-[14px] text-sale">
                  {error}
                </p>
              )}
              <button
                type="submit"
                className={`${BTN_CLS} self-start max-[640px]:w-full max-[640px]:justify-center`}
                disabled={submitting}
              >
                {submitting ? 'در حال ارسال...' : 'ارسال پیام'}
                {!submitting && (
                  <span className="arr">
                    <Icon name="arrow-left" size={16} />
                  </span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

export default ContactPage
