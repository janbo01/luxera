import { usePageMeta } from '../../hooks/usePageMeta'
import { STATIC_META } from './meta'
import type { FC } from 'react'
import { SHIPPING, SHIPPING_LABEL, SHIPPING_NOTE, type ShippingId } from '../../data/shipping'
import Breadcrumb from '../../components/shared/Breadcrumb'
import Icon from '../../components/icons/Icon'
import { RETURN_ELIGIBLE, RETURN_EXCLUDED } from '../../data/returns'
import { RETURN_DAYS } from '../../data/claims'
import { GIFT_WRAP_PRICE } from '../../data/checkout'
import { formatToman } from '../../utils/format'

// Built from the same options checkout sells, so the two can't drift apart.
const CARRIER_LOGO: Record<ShippingId, string> = {
  snapp_box: '/shipping/snapp.webp',
  tipax: '/shipping/tipax.webp',
  post: '/shipping/post.webp',
}

const TIMELINE = SHIPPING.map((o) => ({
  id: o.id,
  logo: CARRIER_LOGO[o.id],
  zone: o.teheranOnly ? 'تهران' : 'سراسر ایران',
  tracked: !o.teheranOnly,
  method: o.name,
  time: o.teheranOnly ? 'همان روز یا روز بعد' : o.etaLabel,
  note: SHIPPING_LABEL,
}))

const JUMP = [
  { href: '#delivery', label: 'زمان تحویل', icon: 'truck' },
  { href: '#packaging', label: 'بسته‌بندی', icon: 'gift' },
  { href: '#returns', label: 'بازگشت کالا', icon: 'refresh' },
  { href: '#conditions', label: 'شرایط بازگشت', icon: 'check' },
]

const SECTION_GAP = 'pt-[clamp(48px,6vw,88px)] scroll-mt-28'
const H2 =
  'font-heading font-bold text-[clamp(24px,2.6vw,34px)] leading-[1.25] m-0 text-ink [text-wrap:balance]'

const RETURN_STEPS = [
  {
    n: '۱',
    title: 'تماس با پشتیبانی',
    body: 'کد سفارشتان را آماده کنید و درخواست بازگشت را در واتس‌اپ یا از طریق فرم تماس بفرستید.',
  },
  {
    n: '۲',
    title: 'آماده‌سازی بسته',
    body: 'قطعه را با پلاک سالم در بسته‌بندی اصلی بگذارید. کد سفارش را روی برگه‌ای بنویسید و داخل بسته قرار دهید.',
  },
  {
    n: '۳',
    title: 'فرستادن بسته',
    body: 'لوکسرا هزینه‌ی بازگشت را می‌پردازد. پیک برای دریافت بسته به نشانی شما می‌آید یا کد پستی برایتان فرستاده می‌شود.',
  },
  {
    n: '۴',
    title: 'بازپرداخت مبلغ',
    body: 'پس از تأیید وضعیت کالا، مبلغ را ظرف ۳ تا ۵ روز کاری به همان کارت یا کیف پولی که با آن پرداخت کرده‌اید برمی‌گردانیم.',
  },
]

const ShippingPage: FC = () => {
  usePageMeta(STATIC_META.shipping)
  return (
    <div className="pb-[clamp(56px,7vw,100px)]">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'ارسال و بازگشت' }]} />
      <div className="max-w-[var(--maxw)] mx-auto px-[var(--pad)]">
        {/* ── Header ── */}
        <header className="pt-6 md:pt-10 flex flex-col items-start gap-4 max-w-[760px] animate-rise">
          <span className="kicker">ارسال و بازگشت</span>
          <h1 className="font-heading font-bold text-[clamp(32px,4.4vw,54px)] leading-[1.15] m-0 text-ink [text-wrap:balance] [&_em]:not-italic [&_em]:font-normal [&_em]:text-copper-dark">
            راهنمای ارسال و <em>بازگشت کالا</em>
          </h1>
          <p className="m-0 text-ink-2 text-[16px] leading-[1.95] max-w-[56ch]">
            به سراسر ایران ارسال می‌کنیم. هزینه‌ی ارسال را هنگام تحویل می‌پردازید. برای بازگشت کالا
            تا {RETURN_DAYS} پس از دریافت فرصت دارید.
          </p>
          <nav aria-label="بخش‌های این صفحه" className="w-full mt-2">
            <ul className="m-0 p-0 list-none flex gap-2 overflow-x-auto scrollbar-none -mx-[var(--pad)] px-[var(--pad)] md:flex-wrap md:overflow-visible md:mx-0 md:px-0">
              {JUMP.map((j) => (
                <li key={j.href} className="shrink-0">
                  <a
                    href={j.href}
                    className="inline-flex items-center gap-2 min-h-11 ps-2 pe-4 rounded-full bg-surface ring-1 ring-rule text-[14px] text-ink-2 transition-colors duration-[var(--dur-fast)] hover:ring-ink hover:text-ink"
                  >
                    <span className="w-7 h-7 rounded-full bg-copper/10 grid place-items-center text-copper-dark">
                      <Icon name={j.icon} size={14} />
                    </span>
                    {j.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </header>

        {/* ── Delivery ── */}
        <section id="delivery" aria-labelledby="delivery-title" className={SECTION_GAP}>
          <div className="flex flex-col gap-3 mb-[clamp(20px,2.6vw,32px)] max-w-[640px]">
            <span className="kicker">زمان‌بندی تحویل</span>
            <h2 id="delivery-title" className={H2}>
              سه روش ارسال، هر سه {SHIPPING_LABEL}
            </h2>
            <p className="m-0 text-ink-2 text-[15px] leading-[1.9]">
              روش ارسال را در مرحله‌ی دوم خرید انتخاب می‌کنید. برای تیپاکس و پست کد رهگیری فرستاده
              می‌شود.
            </p>
          </div>

          <ul className="m-0 p-0 list-none grid grid-cols-3 max-[900px]:grid-cols-1 gap-[clamp(12px,1.4vw,20px)]">
            {TIMELINE.map((row) => (
              <li
                key={row.id}
                className="bg-surface ring-1 ring-rule rounded-[var(--radius-lg)] p-[clamp(20px,2.4vw,28px)] flex flex-col gap-5 card-lift max-[900px]:flex-row max-[900px]:items-center max-[900px]:gap-4"
              >
                <div className="flex items-center justify-between gap-3 max-[900px]:contents">
                  <span className="w-[88px] h-14 shrink-0 rounded-[var(--radius-sm)] bg-white ring-1 ring-rule grid place-items-center p-2 overflow-hidden max-[900px]:w-16 max-[900px]:h-12">
                    <img
                      src={row.logo}
                      alt=""
                      width={96}
                      height={48}
                      loading="lazy"
                      decoding="async"
                      className="block w-[72px] h-10 object-contain max-[900px]:w-12 max-[900px]:h-8"
                    />
                  </span>
                  <span className="text-[12px] font-medium px-3 py-1 rounded-full bg-copper/10 text-copper-dark max-[900px]:hidden">
                    {row.zone}
                  </span>
                </div>
                <div className="flex flex-col gap-1 min-w-0 flex-1">
                  <h3 className="font-heading font-bold text-[19px] m-0 text-ink">{row.method}</h3>
                  <p className="m-0 text-[13px] text-muted">
                    <span className="min-[901px]:hidden">{row.zone} · </span>
                    {row.note}
                    {row.tracked ? ' · کد رهگیری' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-plum font-heading font-bold text-[clamp(17px,1.6vw,20px)] min-[901px]:pt-4 min-[901px]:border-t min-[901px]:border-rule max-[900px]:text-[15px] max-[900px]:text-end max-[900px]:shrink-0 max-[900px]:max-w-[40%]">
                  <Icon name="clock" size={18} className="shrink-0 max-[900px]:hidden" />
                  {row.time}
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-[clamp(12px,1.4vw,20px)] section-band ring-1 ring-rule rounded-[var(--radius-lg)] p-[clamp(18px,2.2vw,24px)] flex items-start gap-4">
            <span className="w-11 h-11 shrink-0 rounded-full bg-surface ring-1 ring-copper/20 grid place-items-center text-copper-dark">
              <Icon name="card" size={19} />
            </span>
            <p className="m-0 text-[15px] leading-[1.9] text-ink-2">
              <strong className="text-ink font-heading">
                هزینه‌ی ارسال به مبلغ سفارش اضافه نمی‌شود.
              </strong>{' '}
              {SHIPPING_NOTE} اگر بسته‌بندی هدیه را انتخاب کنید، هزینه‌ی آن را همراه سفارش
              می‌پردازید.
            </p>
          </div>
        </section>

        {/* ── Packaging ── */}
        <section id="packaging" aria-labelledby="packaging-title" className={SECTION_GAP}>
          <div className="grid grid-cols-[0.9fr_1.1fr] gap-[clamp(24px,4vw,64px)] items-center max-[900px]:grid-cols-1">
            <div className="flex flex-col gap-3">
              <span className="kicker">بسته‌بندی</span>
              <h2 id="packaging-title" className={H2}>
                سفارش چطور بسته‌بندی می‌شود؟
              </h2>
              <p className="m-0 text-ink-2 text-[15px] leading-[1.9]">
                هر قطعه در جعبه‌ی مخصوص لوکسرا با کیف پارچه‌ای ارسال می‌شود. اگر سفارش هدیه است، در
                مرحله‌ی ارسال «بسته‌بندی هدیه» را انتخاب کنید.
              </p>
            </div>
            <ul className="m-0 p-0 list-none grid grid-cols-2 max-[560px]:grid-cols-1 gap-[clamp(12px,1.4vw,20px)]">
              <li className="bg-surface ring-1 ring-rule rounded-[var(--radius-lg)] p-[clamp(20px,2.4vw,28px)] flex flex-col gap-3">
                <span className="w-12 h-12 rounded-full bg-copper/10 grid place-items-center text-copper-dark">
                  <Icon name="bag" size={20} />
                </span>
                <h3 className="font-heading font-bold text-[18px] m-0 text-ink">
                  بسته‌بندی معمولی
                </h3>
                <p className="m-0 text-[14.5px] leading-[1.85] text-ink-2">
                  جعبه‌ی مخصوص لوکسرا با کیف پارچه‌ای، برای همه‌ی سفارش‌ها.
                </p>
              </li>
              <li className="relative overflow-hidden bg-ink text-bg rounded-[var(--radius-lg)] p-[clamp(20px,2.4vw,28px)] flex flex-col gap-3">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none bg-[radial-gradient(70%_90%_at_100%_0%,var(--lx-glow-1),transparent_70%)]"
                />
                <span className="relative w-12 h-12 rounded-full bg-bg/10 grid place-items-center">
                  <Icon name="gift" size={20} />
                </span>
                <h3 className="relative font-heading font-bold text-[18px] m-0">بسته‌بندی هدیه</h3>
                <p className="relative m-0 text-[14.5px] leading-[1.85] opacity-80">
                  جعبه‌ی مخمل و کارت دست‌نویس با متن دلخواه شما، به قیمت{' '}
                  {formatToman(GIFT_WRAP_PRICE)}.
                </p>
              </li>
            </ul>
          </div>
        </section>

        {/* ── Returns process ── */}
        <section id="returns" aria-labelledby="returns-title" className={SECTION_GAP}>
          <div className="flex flex-col gap-3 mb-[clamp(20px,2.6vw,32px)] max-w-[640px]">
            <span className="kicker">سیاست بازگشت</span>
            <h2 id="returns-title" className={H2}>
              بازگشت کالا در چهار قدم
            </h2>
            <p className="m-0 text-ink-2 text-[15px] leading-[1.9]">
              تا {RETURN_DAYS} پس از دریافت سفارش امکان بازگشت وجود دارد. پس از این مهلت مرجوعی
              پذیرفته نمی‌شود.
            </p>
          </div>
          <ol className="relative m-0 p-0 list-none grid grid-cols-4 max-[1000px]:grid-cols-2 max-[560px]:grid-cols-1 gap-[clamp(12px,1.4vw,20px)]">
            <span
              aria-hidden="true"
              className="absolute top-[calc(clamp(20px,2.4vw,28px)+20px)] inset-x-[12%] h-px bg-gradient-to-l from-copper/50 via-rule to-copper/50 max-[1000px]:hidden"
            />
            {RETURN_STEPS.map((st) => (
              <li
                key={st.n}
                className="relative bg-surface ring-1 ring-rule rounded-[var(--radius-lg)] p-[clamp(20px,2.4vw,28px)] flex flex-col gap-3"
              >
                <span className="relative z-[1] w-10 h-10 rounded-full bg-copper-dark text-bg grid place-items-center font-heading font-bold text-[16px] ring-4 ring-surface">
                  {st.n}
                </span>
                <h3 className="font-heading font-bold text-[18px] m-0 text-ink">{st.title}</h3>
                <p className="m-0 text-[14.5px] leading-[1.85] text-ink-2">{st.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ── Conditions ── */}
        <section id="conditions" aria-labelledby="conditions-title" className={SECTION_GAP}>
          <div className="flex flex-col gap-3 mb-[clamp(20px,2.6vw,32px)]">
            <span className="kicker">شرایط بازگشت</span>
            <h2 id="conditions-title" className={H2}>
              کدام کالاها را می‌توانید برگردانید؟
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-[clamp(12px,1.4vw,20px)] max-[900px]:grid-cols-1">
            {(
              [
                ['مشمول بازگشت', RETURN_ELIGIBLE, 'check', 'text-ok', 'bg-ok/10', 'ring-ok/25'],
                [
                  'موارد غیرقابل بازگشت',
                  RETURN_EXCLUDED,
                  'close',
                  'text-sale',
                  'bg-sale/10',
                  'ring-sale/20',
                ],
              ] as const
            ).map(([title, items, icon, tone, tint, edge]) => (
              <div
                key={title}
                className={`bg-surface ring-1 ${edge} rounded-[var(--radius-lg)] p-[clamp(20px,2.6vw,32px)]`}
              >
                <h3 className="font-heading text-[18px] font-bold m-0 mb-4 text-ink flex items-center gap-3">
                  <span
                    className={`w-10 h-10 rounded-full ${tint} ${tone} grid place-items-center`}
                  >
                    <Icon name={icon} size={18} strokeWidth={2} />
                  </span>
                  {title}
                </h3>
                <ul className="list-none p-0 m-0 flex flex-col">
                  {items.map((t) => (
                    <li
                      key={t}
                      className="flex items-start gap-3 py-3 border-b border-rule last:border-b-0 text-[15px] leading-[1.75] text-ink-2"
                    >
                      <Icon
                        name={icon}
                        size={15}
                        strokeWidth={2}
                        className={`${tone} shrink-0 mt-[6px]`}
                      />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* ── CTA ── */}
        <aside className="mt-[clamp(48px,6vw,88px)] relative overflow-hidden rounded-[var(--radius-xl)] bg-ink text-bg p-[clamp(28px,4vw,56px)] flex items-center justify-between gap-6 max-[640px]:flex-col max-[640px]:items-start">
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none bg-[radial-gradient(50%_80%_at_90%_0%,var(--lx-glow-1),transparent_70%)]"
          />
          <div className="relative flex flex-col gap-2">
            <h2 className="font-heading font-bold text-[clamp(22px,2.6vw,32px)] m-0">
              برای بازگشت کالا راهنمایی می‌خواهید؟
            </h2>
            <p className="m-0 text-[15px] leading-[1.8] opacity-75">
              تیم پشتیبانی لوکسرا پاسخگوست.
            </p>
          </div>
          <div className="relative flex gap-3 flex-wrap max-[640px]:w-full">
            <a
              href="/contact"
              className="inline-flex items-center gap-2.5 min-h-12 px-6 rounded-full bg-bg text-ink text-[15px] font-medium transition-colors duration-[var(--dur-fast)] hover:bg-copper-2 hover:text-bg max-[640px]:flex-1 max-[640px]:justify-center"
            >
              تماس با ما
              <Icon name="arrow-left" size={16} />
            </a>
            <a
              href="/faq"
              className="inline-flex items-center min-h-12 px-6 rounded-full ring-1 ring-bg/40 text-bg text-[15px] transition-colors duration-[var(--dur-fast)] hover:bg-bg hover:text-ink max-[640px]:flex-1 max-[640px]:justify-center"
            >
              پرسش‌های متداول
            </a>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default ShippingPage
