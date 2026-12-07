import { usePageMeta } from '../../hooks/usePageMeta'
import { STATIC_META } from './meta'
import { useEffect, useRef, useState, type FC, type SyntheticEvent } from 'react'
import { BTN_CLS } from '../../components/ui/Button'
import { useSettingsStore } from '../../store/settingsStore'
import type { SocialSettings } from '../../lib/ssr'
import { sendContactMessage } from '../../api/store'
import { HttpError } from '../../api/client'
import Breadcrumb from '../../components/shared/Breadcrumb'
import { IconBale, IconInstagram, IconWhatsApp } from '../../components/icons/BrandIcons'
import { groupPhone, toLatinDigits } from '../../utils/format'
import Icon from '../../components/icons/Icon'
import { useHydrated } from '../../hooks/useHydrated'
import {
  isSupportOpen,
  SUPPORT_HOURS_FA,
  SUPPORT_HOURS_SPOKEN,
  SUPPORT_OPENS_SPOKEN,
} from '../../data/support'

/** Used when the admin has not set a support number in store settings. */
const FALLBACK_PHONE = '+989128494308'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const WHATSAPP_GREETING = 'سلام، از سایت لوکسرا پیام می‌دهم.'

/**
 * The hours, with a live green dot only while support is actually answering (Tehran time).
 * The clock is the visitor's, so the open/closed state appears after hydration; the server
 * renders the plain hours.
 */
const SupportHoursPill: FC = () => {
  const hydrated = useHydrated()
  const open = hydrated && isSupportOpen()
  const closed = hydrated && !open
  return (
    <span
      className={`inline-flex items-center gap-2 min-h-9 px-3.5 rounded-full text-[13px] font-medium ${closed ? 'bg-bg-2 text-ink-2' : 'bg-ok/10 text-ok'}`}
    >
      {open && (
        <span aria-hidden="true" className="relative flex w-2 h-2">
          <span className="absolute inset-0 rounded-full bg-ok opacity-60 animate-ping motion-reduce:hidden" />
          <span className="relative w-2 h-2 rounded-full bg-ok" />
        </span>
      )}
      {closed && <Icon name="clock" size={14} />}
      {closed
        ? `پاسخ از ساعت ${SUPPORT_OPENS_SPOKEN} · هر روز ${SUPPORT_HOURS_FA}`
        : `پاسخگویی هر روز، ساعت ${SUPPORT_HOURS_FA}`}
    </span>
  )
}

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

const QUICK_LINKS = [
  { to: '/faq#delivery', label: 'زمان ارسال سفارش', icon: 'truck' },
  { to: '/shipping#returns', label: 'بازگشت و تعویض کالا', icon: 'refresh' },
  { to: '/faq#size', label: 'راهنمای سایز', icon: 'sliders' },
]

const SECTION = 'max-w-[var(--maxw)] mx-auto px-[var(--pad)]'
const ICON_BADGE =
  'w-12 h-12 rounded-full bg-copper/10 grid place-items-center text-copper-dark shrink-0'
const CONTACT_LINK =
  'flex items-center gap-2 min-h-11 text-[17px] font-medium text-ink transition-colors duration-[var(--dur-fast)] hover:text-plum'
const FIELD = 'flex flex-col gap-2'
const LABEL = 'text-[14px] font-medium text-ink'
const ERR = 'text-[13px] text-sale leading-[1.6]'
const INPUT =
  'font-body text-[15px] text-ink bg-bg border rounded-[var(--radius-sm)] px-4 py-3 min-h-12 outline-none transition-[border-color,box-shadow] duration-[var(--dur-fast)] focus:border-ink focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-plum)_18%,transparent)] appearance-none'
const fieldEdge = (bad: boolean) => (bad ? 'border-sale' : 'border-field')

type ContactErrors = { name?: string; phone?: string; message?: string }

interface ContactPageProps {
  /** Store settings from SSR. The settings store only fills on the client, so without
   *  these the social links and phone appeared after hydration and pushed the page. */
  initialSettings?: SocialSettings
}

const ContactPage: FC<ContactPageProps> = ({ initialSettings }) => {
  usePageMeta(STATIC_META.contact)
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
    { label: 'اینستاگرام', href: instagramUrl, Icon: IconInstagram },
    { label: 'بله', href: baleLink, Icon: IconBale },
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
    if (!form.name.trim()) next.name = 'نام و نام خانوادگی‌تان را بنویسید.'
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
          ? 'فعلاً نمی‌توانید پیام دیگری بفرستید. کمی بعد دوباره امتحان کنید یا با پشتیبانی تماس بگیرید.'
          : 'پیام ارسال نشد. دوباره امتحان کنید یا در واتس‌اپ به پشتیبانی پیام بدهید.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const set =
    (field: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((f) => ({ ...f, [field]: e.target.value }))
      if (field === 'name' || field === 'phone' || field === 'message') {
        setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev))
      }
    }

  const resetForm = () => {
    setSubmitted(false)
    setForm({ name: '', phone: '', subject: SUBJECTS[0], message: '' })
    requestAnimationFrame(() => nameRef.current?.focus())
  }

  return (
    <div className="pb-[clamp(48px,6vw,88px)]">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'تماس با ما' }]} />

      {/* ── Header ───────────────────────────────────────── */}
      <header className={`${SECTION} pt-6 md:pt-10 pb-[clamp(28px,3.5vw,48px)]`}>
        <div className="flex flex-col items-start gap-4 max-w-[720px] animate-rise">
          <span className="kicker">تماس با لوکسرا</span>
          <h1 className="font-heading font-bold text-[clamp(34px,4.6vw,58px)] leading-[1.15] m-0 text-ink [text-wrap:balance] [&_em]:not-italic [&_em]:font-normal [&_em]:text-copper-dark">
            چطور با <em>پشتیبانی لوکسرا</em> تماس بگیرم؟
          </h1>
          <p className="m-0 text-ink-2 text-[16px] leading-[1.95] max-w-[56ch]">
            برای راهنمایی خرید یا پیگیری سفارش، در واتس‌اپ پیام بدهید، تلفنی تماس بگیرید یا فرم این
            صفحه را پر کنید.
          </p>
          <SupportHoursPill />
        </div>
      </header>

      {/* ── Channels ─────────────────────────────────────── */}
      <section aria-label="راه‌های ارتباط" className={SECTION}>
        <ul className="m-0 p-0 list-none grid grid-cols-3 max-[900px]:grid-cols-1 gap-[clamp(12px,1.4vw,20px)]">
          <li>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative overflow-hidden h-full flex flex-col gap-5 rounded-[var(--radius-lg)] bg-ink text-bg p-[clamp(22px,2.4vw,32px)] card-lift"
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none bg-[radial-gradient(70%_90%_at_100%_0%,var(--lx-glow-1),transparent_70%)]"
              />
              <span className="relative flex items-center justify-between gap-3">
                <span className="w-12 h-12 rounded-full bg-bg/10 grid place-items-center">
                  <IconWhatsApp size={22} />
                </span>
                <span className="text-[12px] font-medium px-3 py-1 rounded-full bg-bg/10">
                  سریع‌ترین راه
                </span>
              </span>
              <span className="relative flex flex-col gap-1">
                <span className="font-heading font-bold text-[22px]">پیام در واتس‌اپ</span>
                <span className="text-[14px] opacity-75 leading-[1.7]">
                  عکس محصول یا شماره‌ی سفارش را مستقیم بفرستید.
                </span>
              </span>
              <span className="relative mt-auto inline-flex items-center gap-2 text-[14px] font-medium">
                شروع گفت‌وگو
                <Icon
                  name="arrow-left"
                  size={16}
                  className="transition-transform duration-[var(--dur-fast)] group-hover:-translate-x-1"
                />
              </span>
            </a>
          </li>

          <li className="h-full flex flex-col gap-5 rounded-[var(--radius-lg)] bg-surface ring-1 ring-rule p-[clamp(22px,2.4vw,32px)]">
            <span className={ICON_BADGE}>
              <Icon name="phone" size={20} />
            </span>
            <span className="flex flex-col gap-1">
              <span className="font-heading font-bold text-[22px] text-ink">تماس تلفنی</span>
              <span className="text-[14px] text-muted leading-[1.7]">
                هر روز از {SUPPORT_HOURS_FA}
              </span>
            </span>
            <span className="mt-auto flex flex-col">
              <a href={telHref(supportPhone)} className={CONTACT_LINK}>
                <bdi dir="ltr">{groupPhone(supportPhone)}</bdi>
                <span className="text-[13px] font-normal text-muted">موبایل</span>
              </a>
              {supportLandline && (
                <a href={telHref(supportLandline)} className={CONTACT_LINK}>
                  <bdi dir="ltr">{groupPhone(supportLandline)}</bdi>
                  <span className="text-[13px] font-normal text-muted">ثابت</span>
                </a>
              )}
            </span>
          </li>

          <li className="h-full flex flex-col gap-5 rounded-[var(--radius-lg)] bg-surface ring-1 ring-rule p-[clamp(22px,2.4vw,32px)]">
            <span className={ICON_BADGE}>
              <Icon name={supportEmail ? 'mail' : 'message'} size={20} />
            </span>
            <span className="flex flex-col gap-1">
              <span className="font-heading font-bold text-[22px] text-ink">
                {supportEmail
                  ? socialLinks.length
                    ? 'ایمیل و شبکه‌های اجتماعی'
                    : 'ایمیل پشتیبانی'
                  : socialLinks.length
                    ? 'شبکه‌های اجتماعی'
                    : 'راهنمای خرید'}
              </span>
              <span className="text-[14px] text-muted leading-[1.7]">
                {supportEmail || socialLinks.length
                  ? 'برای پرسش‌های غیرفوری'
                  : 'پاسخ پرسش‌های رایج درباره‌ی سفارش، ارسال و بازگشت کالا'}
              </span>
            </span>
            <span className="mt-auto flex flex-col gap-3">
              {supportEmail && (
                <a
                  href={`mailto:${supportEmail}`}
                  dir="ltr"
                  className={`${CONTACT_LINK} justify-end`}
                >
                  {supportEmail}
                </a>
              )}
              {socialLinks.length > 0 && (
                <span className="flex gap-2 flex-wrap">
                  {socialLinks.map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${s.label} لوکسرا`}
                      className="inline-flex items-center gap-2 min-h-11 px-4 rounded-full ring-1 ring-rule bg-bg text-[14px] text-ink-2 transition-colors duration-[var(--dur-fast)] hover:bg-ink hover:text-bg hover:ring-ink"
                    >
                      <s.Icon size={16} />
                      {s.label}
                    </a>
                  ))}
                </span>
              )}
              {!supportEmail && socialLinks.length === 0 && (
                <a href="/faq" className="link-draw self-start">
                  پرسش‌های متداول
                </a>
              )}
            </span>
          </li>
        </ul>
      </section>

      {/* ── Form + help ──────────────────────────────────── */}
      <section
        aria-labelledby="cf-title"
        className={`${SECTION} pt-[clamp(40px,5vw,72px)] grid grid-cols-[1.45fr_1fr] gap-[clamp(20px,3vw,40px)] items-start max-[900px]:grid-cols-1`}
      >
        <div className="bg-surface ring-1 ring-rule rounded-[var(--radius-xl)] p-[clamp(22px,3.4vw,48px)] shadow-[var(--shadow-soft)]">
          {submitted ? (
            <div className="flex flex-col items-center text-center py-10 gap-4 animate-rise">
              <span
                className="w-16 h-16 bg-ok/10 text-ok grid place-items-center rounded-full"
                aria-hidden="true"
              >
                <Icon name="check" size={28} strokeWidth={2} />
              </span>
              <h2
                id="cf-title"
                ref={successRef}
                tabIndex={-1}
                className="font-heading font-bold text-[24px] m-0 text-ink focus:outline-none"
              >
                پیام شما ارسال شد
              </h2>
              <p className="text-[15px] text-ink-2 m-0 max-w-[40ch] leading-[1.8]">
                از طریق شماره‌ی تلفن یا ایمیلی که وارد کردید، به شما پاسخ می‌دهیم.
              </p>
              <button className={`${BTN_CLS} mt-2`} onClick={resetForm}>
                ارسال پیام جدید
              </button>
            </div>
          ) : (
            <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
              <div className="flex flex-col gap-2 mb-2">
                <h2
                  id="cf-title"
                  className="font-heading font-bold text-[clamp(24px,2.4vw,30px)] text-ink m-0"
                >
                  ارسال پیام
                </h2>
                <p className="m-0 text-[14px] text-muted">
                  همه‌ی بخش‌های فرم را پر کنید. معمولاً همان روز پاسخ می‌دهیم.
                </p>
              </div>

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
                    <span id="cf-name-err" className={ERR}>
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
                    <span id="cf-phone-err" className={ERR}>
                      {fieldErrors.phone}
                    </span>
                  ) : null}
                </div>
              </div>

              <fieldset className="m-0 p-0 border-0 flex flex-col gap-2.5">
                <legend className={`${LABEL} mb-2.5`}>موضوع</legend>
                <div className="flex flex-wrap gap-2">
                  {SUBJECTS.map((s) => (
                    <label
                      key={s}
                      className="relative inline-flex items-center min-h-11 px-4 rounded-full ring-1 ring-field bg-bg text-[14px] text-ink-2 cursor-pointer transition-colors duration-[var(--dur-fast)] hover:ring-ink has-[:checked]:bg-ink has-[:checked]:text-bg has-[:checked]:ring-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-plum"
                    >
                      <input
                        type="radio"
                        name="cf-subject"
                        value={s}
                        checked={form.subject === s}
                        onChange={set('subject')}
                        className="sr-only"
                      />
                      {s}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className={FIELD}>
                <label htmlFor="cf-message" className={LABEL}>
                  پیام
                </label>
                <textarea
                  ref={messageRef}
                  id="cf-message"
                  value={form.message}
                  onChange={set('message')}
                  placeholder="اگر درباره‌ی سفارشتان می‌پرسید، شماره‌ی سفارش را هم بنویسید."
                  rows={6}
                  maxLength={3000}
                  required
                  aria-invalid={fieldErrors.message ? true : undefined}
                  aria-describedby={fieldErrors.message ? 'cf-message-err' : undefined}
                  className={`${INPUT} resize-y ${fieldEdge(!!fieldErrors.message)}`}
                />
                {fieldErrors.message ? (
                  <span id="cf-message-err" className={ERR}>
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
                {submitting ? 'در حال ارسال…' : 'ارسال پیام'}
                {!submitting && (
                  <span className="arr">
                    <Icon name="arrow-left" size={16} />
                  </span>
                )}
              </button>
            </form>
          )}
        </div>

        <aside className="sticky top-[120px] max-[900px]:static flex flex-col gap-[clamp(14px,1.6vw,20px)]">
          <div className="section-band ring-1 ring-rule rounded-[var(--radius-lg)] p-[clamp(22px,2.4vw,32px)] flex flex-col gap-4">
            <h2 className="font-heading font-bold text-[20px] m-0 text-ink">
              راهنمای ارسال، بازگشت و سایز
            </h2>
            <ul className="m-0 p-0 list-none flex flex-col">
              {QUICK_LINKS.map((q) => (
                <li key={q.to} className="border-b border-rule last:border-b-0">
                  <a
                    href={q.to}
                    className="group flex items-center gap-3 min-h-14 text-[15px] text-ink transition-colors duration-[var(--dur-fast)] hover:text-plum"
                  >
                    <span className="w-9 h-9 rounded-full bg-surface ring-1 ring-rule grid place-items-center text-copper-dark shrink-0">
                      <Icon name={q.icon} size={16} />
                    </span>
                    <span className="flex-1">{q.label}</span>
                    <Icon
                      name="chevron-left"
                      size={16}
                      className="text-muted transition-transform duration-[var(--dur-fast)] group-hover:-translate-x-1"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-surface ring-1 ring-rule rounded-[var(--radius-lg)] p-[clamp(22px,2.4vw,32px)] flex gap-4 items-start">
            <span className={ICON_BADGE}>
              <Icon name="clock" size={20} />
            </span>
            <div className="flex flex-col gap-1.5">
              <h2 className="font-heading font-bold text-[18px] m-0 text-ink">ساعات پاسخگویی</h2>
              <p className="m-0 text-[14px] leading-[1.85] text-ink-2">
                هر روز هفته، {SUPPORT_HOURS_SPOKEN}. پیام‌هایی که بیرون از این ساعت‌ها برسند، روز
                بعد پاسخ داده می‌شوند.
              </p>
            </div>
          </div>
        </aside>
      </section>
    </div>
  )
}

export default ContactPage
