import { usePageMeta } from '../../hooks/usePageMeta'
import { useCallback, useState, type FC } from 'react'
import whyLuxera from '../../assets/images/why-luxera.webp'
import NazarkadeBadge from '../../components/shared/NazarkadeBadge'
import { BTN_CLS, BTN_GHOST_CLS } from '../../components/ui/Button'
import Breadcrumb from '../../components/shared/Breadcrumb'
import Icon from '../../components/icons/Icon'
import { ABOUT_DESCRIPTION, CLAIMS, RETURN_DAYS } from '../../data/claims'

const HERO_IMG = typeof whyLuxera === 'string' ? whyLuxera : whyLuxera.src

const STATS = [
  { value: '۳ آزمون', label: 'آب، عرق و عطر، پیش از ورود هر طرح' },
  { value: RETURN_DAYS, label: 'بازگشت رایگان' },
  { value: '۱۰ تا ۲۲', label: 'پشتیبانی هر روز هفته' },
  { value: 'سراسر ایران', label: 'ارسال با کد رهگیری' },
]

/** How a piece gets into the store: the story told as three steps. */
const STEPS = [
  {
    icon: 'search',
    title: 'انتخاب',
    body: 'از میان گزینه‌های بازار، طرح‌هایی را برمی‌داریم که روکش، جنس و ماندگاری‌شان به نظر قابل اعتماد است.',
  },
  {
    icon: 'zap',
    title: 'آزمایش',
    body: 'نمونه‌ها استفاده می‌شوند و با آب، عرق و عطر تست می‌شوند. اگر استاندارد ما را نداشتند، نمی‌آیند.',
  },
  {
    icon: 'check',
    title: 'عرضه',
    body: 'فقط آنچه سربلند بیرون آمده به فروشگاه می‌آید؛ مجموعه‌ای کوچک اما قابل اعتماد.',
  },
]

const VALUES = [
  {
    icon: 'spark',
    title: 'انتخاب دقیق',
    body: 'هر قطعه‌ای که در لوکسرا می‌فروشیم از میان صدها گزینه انتخاب شده. کیفیت روکش، ایمنی پوست، و ماندگاری طرح — سه معیار اصلی ما برای انتخاب هستند.',
  },
  {
    icon: 'shield',
    title: 'بدون نیکل',
    body: 'تمام قطعات موجود در لوکسرا از آلیاژ بدون نیکل ساخته شده‌اند. اگر پوست حساس دارید یا قبلاً از زیورآلات ارزان دچار حساسیت شده‌اید، اینجا جای مطمئنی برای خرید است.',
  },
  {
    icon: 'refresh',
    title: 'خرید مطمئن',
    body: `تا ${RETURN_DAYS} پس از دریافت، اگر نظرتان عوض شد قطعه را بدون هزینه بازمی‌گردانیم. همین تعهد به کیفیت ما را از بازار پر از جنس بی‌کیفیت متمایز می‌کند.`,
  },
]

const SECTION = 'max-w-[var(--maxw)] mx-auto px-[var(--pad)]'
const H2 =
  'font-heading font-bold text-[clamp(26px,3vw,40px)] leading-[1.25] m-0 text-ink [text-wrap:balance] [&_em]:not-italic [&_em]:font-normal [&_em]:text-copper-dark'

const AboutPage: FC = () => {
  usePageMeta({
    title: 'درباره لوکسرا؛ فروشگاه جواهرات فانتزی',
    description: ABOUT_DESCRIPTION,
  })
  const [showReviews, setShowReviews] = useState(true)
  const hideReviews = useCallback(() => setShowReviews(false), [])

  return (
    <div className="pb-[clamp(56px,7vw,100px)]">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'درباره‌ی ما' }]} />

      {/* ── Hero ─────────────────────────────────────────── */}
      <header
        className={`${SECTION} pt-6 md:pt-10 pb-[clamp(40px,5vw,72px)] grid grid-cols-[1fr_1fr] gap-[clamp(32px,5vw,80px)] items-center max-md:grid-cols-1`}
      >
        <div className="flex flex-col items-start gap-5 min-w-0 animate-rise">
          <span className="kicker">درباره‌ی لوکسرا</span>
          <h1 className="font-heading font-bold text-[clamp(34px,4.6vw,60px)] leading-[1.15] m-0 text-ink [text-wrap:balance] [&_em]:not-italic [&_em]:font-normal [&_em]:text-copper-dark">
            خودمان نمی‌سازیم؛ <em>انتخاب و آزمایش می‌کنیم.</em>
          </h1>
          <p className="m-0 text-ink-2 text-[16px] leading-[1.95] max-w-[52ch]">
            لوکسرا فروشگاه {CLAIMS.kind} است. هر طرح پیش از آن‌که به فروشگاه بیاید، پوشیده و با آب،
            عرق و عطر آزمایش می‌شود — تا شما با خیال راحت بخرید، بپوشید و هدیه بدهید.
          </p>
          <div className="flex flex-wrap gap-3 mt-2 max-sm:w-full max-sm:flex-col">
            <a
              href="/category/new"
              className={`${BTN_CLS} whitespace-nowrap max-sm:justify-center`}
            >
              مشاهده‌ی محصولات
              <span className="arr">
                <Icon name="arrow-left" size={16} />
              </span>
            </a>
            <a href="#story" className={`${BTN_GHOST_CLS} whitespace-nowrap max-sm:justify-center`}>
              داستان ما
            </a>
          </div>
        </div>

        <div className="relative min-w-0 max-md:order-first">
          <div className="relative aspect-[5/4] max-md:aspect-[4/3] rounded-[var(--radius-xl)] overflow-hidden bg-gradient-to-br from-bg-2 to-dust-rose shadow-[var(--shadow-soft)]">
            <img
              src={HERO_IMG}
              alt="چیدمان جواهرات فانتزی لوکسرا"
              width={690}
              height={776}
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent"
            />
          </div>
          {/* Floating quote card */}
          <figure className="absolute -bottom-6 start-3 md:-start-8 m-0 max-w-[300px] bg-surface/95 backdrop-blur-sm rounded-[var(--radius-lg)] ring-1 ring-rule shadow-[var(--shadow-lift)] p-5 max-sm:hidden">
            <span
              aria-hidden="true"
              className="block font-wordmark text-[48px] leading-[0.6] text-copper h-5"
            >
              ”
            </span>
            <blockquote className="m-0 font-heading text-[16px] leading-[1.7] text-ink">
              جواهر فانتزی خوب نباید تعریف پنهانی داشته باشد.
            </blockquote>
            <figcaption className="mt-2 text-[12.5px] text-muted">— تیم لوکسرا</figcaption>
          </figure>
        </div>
      </header>

      {/* ── Stats ────────────────────────────────────────── */}
      <section aria-label="لوکسرا در یک نگاه" className={SECTION}>
        <dl className="m-0 grid grid-cols-4 max-[900px]:grid-cols-2 gap-px bg-rule rounded-[var(--radius-lg)] overflow-hidden ring-1 ring-rule">
          {STATS.map((s) => (
            <div
              key={s.label}
              className="bg-surface py-[clamp(24px,3vw,40px)] px-5 text-center flex flex-col-reverse gap-1.5"
            >
              <dt className="text-[13px] text-muted leading-[1.6]">{s.label}</dt>
              <dd className="m-0 font-heading font-bold text-[clamp(24px,2.8vw,38px)] leading-[1.2] text-ink [font-feature-settings:'tnum']">
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── Story + process ─────────────────────────────── */}
      <section
        id="story"
        aria-labelledby="story-title"
        className={`${SECTION} scroll-mt-28 pt-[clamp(56px,7vw,104px)] grid grid-cols-[0.9fr_1.1fr] gap-[clamp(32px,6vw,96px)] items-start max-[900px]:grid-cols-1`}
      >
        <div className="sticky top-[120px] max-[900px]:static flex flex-col gap-5">
          <span className="kicker">چرا لوکسرا؟</span>
          <h2 id="story-title" className={H2}>
            از یک مشکل آشنا <em>شروع شد.</em>
          </h2>
          <p className="m-0 text-ink-2 text-[15.5px] leading-[1.95]">
            بازار جواهرات فانتزی ایران پر از محصولاتی است که سریع رنگ می‌دهند، پوست را حساس می‌کنند،
            یا با تصویر و توضیحاتشان فرق دارند. لوکسرا با این مشکل شروع شد.
          </p>
          <p className="m-0 text-ink-2 text-[15.5px] leading-[1.95]">
            نتیجه؟ یک مجموعه‌ی کوچک اما قابل اعتماد از جواهراتی که می‌توانید با خیال راحت بخرید،
            بپوشید، و هدیه بدهید.
          </p>
        </div>

        <ol className="m-0 p-0 list-none relative flex flex-col gap-4">
          {/* connector line between the step badges */}
          <span
            aria-hidden="true"
            className="absolute top-8 bottom-8 start-[calc(clamp(20px,2.4vw,28px)+24px)] w-px bg-gradient-to-b from-copper/50 via-rule to-copper/50"
          />
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="relative bg-surface ring-1 ring-rule rounded-[var(--radius-lg)] p-[clamp(20px,2.4vw,28px)] flex gap-5 items-start card-lift"
            >
              <span className="relative z-[1] w-12 h-12 shrink-0 rounded-full bg-bg grid place-items-center ring-1 ring-copper/30 text-copper-dark">
                <Icon name={s.icon} size={20} strokeWidth={1.6} />
              </span>
              <div className="min-w-0">
                <span className="text-[12.5px] text-muted">مرحله‌ی {['اول', 'دوم', 'سوم'][i]}</span>
                <h3 className="font-heading font-bold text-[20px] m-0 mt-0.5 mb-2 text-ink">
                  {s.title}
                </h3>
                <p className="m-0 text-[14.5px] leading-[1.9] text-ink-2">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Values ──────────────────────────────────────── */}
      <section aria-labelledby="values-title" className={`${SECTION} pt-[clamp(56px,7vw,104px)]`}>
        <div className="flex flex-col items-center text-center gap-4 mb-[clamp(28px,3.5vw,48px)]">
          <span className="kicker">ارزش‌های ما</span>
          <h2 id="values-title" className={H2}>
            سه قولی که <em>پایش می‌ایستیم</em>
          </h2>
        </div>
        <div className="grid grid-cols-3 gap-[clamp(14px,1.6vw,24px)] max-[900px]:grid-cols-1">
          {VALUES.map((v, i) => (
            <article
              key={v.title}
              className="relative overflow-hidden bg-surface ring-1 ring-rule rounded-[var(--radius-lg)] p-[clamp(24px,2.6vw,36px)] flex flex-col gap-4 card-lift"
            >
              <span
                aria-hidden="true"
                className="absolute top-[clamp(24px,2.6vw,36px)] end-[clamp(24px,2.6vw,36px)] font-heading text-[13px] leading-none text-muted [font-feature-settings:'tnum'] select-none"
              >
                {['۰۱', '۰۲', '۰۳'][i]}
              </span>
              <span className="w-12 h-12 rounded-full bg-copper/10 grid place-items-center text-copper-dark">
                <Icon name={v.icon} size={20} strokeWidth={1.6} />
              </span>
              <h3 className="font-heading font-bold text-[20px] m-0 text-ink">{v.title}</h3>
              <p className="m-0 text-[14.5px] leading-[1.9] text-ink-2">{v.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── Reviews (Nazarkade) — the whole block disappears if the badge can't load ── */}
      {showReviews && (
        <section className={`${SECTION} pt-[clamp(40px,5vw,72px)]`}>
          <div className="flex items-center justify-between gap-10 section-band ring-1 ring-rule rounded-[var(--radius-lg)] py-9 px-[clamp(24px,4vw,48px)] max-[640px]:flex-col max-[640px]:text-center max-[640px]:gap-6">
            <div className="max-w-[560px] flex flex-col gap-3 max-[640px]:items-center">
              <span className="kicker">نظر مشتریان</span>
              <h2 className="font-heading font-bold text-[clamp(22px,2.4vw,30px)] m-0 text-ink">
                تجربه‌ی خرید از لوکسرا، از زبان مشتریان
              </h2>
              <p className="text-sm leading-[1.85] text-ink-2 m-0">
                نظرات مشتریان لوکسرا در نظرکده، سایت مستقل ثبت نظر، منتشر می‌شود. اگر از ما خرید
                کرده‌اید، خوشحال می‌شویم تجربه‌تان را آنجا بنویسید.
              </p>
            </div>
            <div className="shrink-0">
              <NazarkadeBadge onFail={hideReviews} />
            </div>
          </div>
        </section>
      )}

      {/* ── CTA ─────────────────────────────────────────── */}
      <section className={`${SECTION} pt-[clamp(40px,5vw,72px)]`}>
        <div className="relative overflow-hidden rounded-[var(--radius-xl)] bg-ink text-bg text-center py-[clamp(44px,6vw,80px)] px-[clamp(20px,4vw,56px)]">
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none bg-[radial-gradient(50%_70%_at_85%_0%,var(--lx-glow-1),transparent_70%),radial-gradient(45%_60%_at_10%_100%,color-mix(in_srgb,var(--color-plum)_35%,transparent),transparent_70%)]"
          />
          <div className="relative flex flex-col items-center gap-4">
            <h2 className="font-heading font-bold text-[clamp(28px,3.4vw,46px)] leading-[1.2] m-0">
              سوالی دارید؟
            </h2>
            <p className="m-0 text-[15.5px] leading-[1.9] max-w-[52ch] opacity-80">
              لوکسرا از تهران به سراسر ایران ارسال می‌کند و تیم پشتیبانی روزانه از ساعت ۱۰ تا ۲۲
              پاسخگوی شماست.
            </p>
            <div className="flex gap-3 justify-center flex-wrap mt-3">
              <a
                href="/contact"
                className={`${BTN_CLS} !bg-bg !text-ink !border-bg hover:!bg-copper-2 hover:!text-bg hover:!border-copper-2`}
              >
                تماس با ما
                <span className="arr">
                  <Icon name="arrow-left" size={16} />
                </span>
              </a>
              <a
                href="/faq"
                className={`${BTN_GHOST_CLS} !text-bg !border-bg/40 hover:!bg-bg hover:!text-ink hover:!border-bg`}
              >
                سوالات متداول
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default AboutPage
