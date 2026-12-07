import { usePageMeta } from '../../hooks/usePageMeta'
import { STATIC_META } from './meta'
import { useEffect, useId, useMemo, useRef, useState, memo, type FC } from 'react'
import Breadcrumb from '../../components/shared/Breadcrumb'
import Icon from '../../components/icons/Icon'
import { formatToman, normalizeQuery, toFa } from '../../utils/format'
import { CLAIMS, FAQ_AUTHENTIC_ANSWER, RETURN_DAYS } from '../../data/claims'
import { SUPPORT_HOURS_FA } from '../../data/support'
import { RETURN_EXCLUDED } from '../../data/returns'
import { GIFT_WRAP_PRICE } from '../../data/checkout'
import { DELIVERY_PROMISE, SHIPPING_NOTE } from '../../data/shipping'

interface FaqItem {
  q: string
  a: string
  /** Anchor for deep links (/faq#size) from the footer, product tabs and contact page. */
  id?: string
}

interface FaqSection {
  /** Anchor for the category list; prefixed so it can't clash with a question's id. */
  id: string
  title: string
  icon: string
  items: FaqItem[]
}

const SECTIONS: FaqSection[] = [
  {
    id: 'faq-orders',
    title: 'خرید و سفارش',
    icon: 'bag',
    items: [
      {
        q: 'آیا محصولات لوکسرا اصل هستند؟',
        a: FAQ_AUTHENTIC_ANSWER,
      },
      {
        q: 'زیورآلات لوکسرا از چه جنسی هستند؟',
        a: 'زیورآلات لوکسرا فانتزی‌اند و از آلیاژ بدون نیکل با روکش رنگی ساخته شده‌اند. در این قطعات از فلزات و سنگ‌های قیمتی واقعی استفاده نمی‌شود.',
      },
      {
        id: 'size',
        q: 'چطور سایز مناسب را انتخاب کنم؟',
        a: `برای مدل‌های سایزبندی‌شده، «راهنمای سایز» را در صفحه‌ی محصول باز کنید. اگر اندازه‌ی موردنظرتان را پیدا نکردید، پیش از خرید در واتس‌اپ از ما بپرسید. برای گردنبند، دور گردنتان را با متر نواری اندازه بگیرید؛ طول ۴۵ سانتی‌متر برای بیشتر افراد مناسب است. تا ${RETURN_DAYS} پس از دریافت هم می‌توانید طبق شرایط بازگشت، درخواست تعویض بدهید.`,
      },
      {
        q: 'چطور پیش از خرید راهنمایی بگیرم؟',
        a: 'پرسشتان را در واتس‌اپ یا از طریق فرم «تماس با ما» بفرستید.',
      },
    ],
  },
  {
    id: 'faq-shipping',
    title: 'ارسال و تحویل',
    icon: 'truck',
    items: [
      {
        q: 'هزینه‌ی ارسال چقدر است؟',
        a: `ارسال با اسنپ‌باکس، تیپاکس و پست پیشتاز پس‌کرایه است. کرایه به مبلغ سفارش اضافه نمی‌شود. ${SHIPPING_NOTE}`,
      },
      {
        id: 'delivery',
        q: 'چقدر طول می‌کشد تا سفارشم برسد؟',
        a: `${DELIVERY_PROMISE.tehran}. ${DELIVERY_PROMISE.iran}. برای سفارش‌هایی که با تیپاکس یا پست می‌فرستیم، کد رهگیری دریافت می‌کنید.`,
      },
      {
        q: 'آیا به شهرستان‌ها هم ارسال می‌کنید؟',
        a: 'بله. با تیپاکس یا پست پیشتاز به همه‌ی شهرهای ایران ارسال می‌کنیم.',
      },
      {
        q: 'بسته‌بندی چگونه است؟',
        a: `هر قطعه را در جعبه‌ی مخصوص لوکسرا همراه با کیف پارچه‌ای می‌فرستیم. اگر جعبه‌ی مخمل و کارت دست‌نویس با متن خودتان می‌خواهید، در مرحله‌ی ارسال «بسته‌بندی هدیه» را انتخاب کنید. هزینه‌ی آن ${formatToman(GIFT_WRAP_PRICE)} است.`,
      },
    ],
  },
  {
    id: 'faq-quality',
    title: 'کیفیت و ضمانت',
    icon: 'shield',
    items: [
      {
        q: 'کیفیت محصولات چگونه تضمین می‌شود؟',
        a: `همه‌ی قطعات از ${CLAIMS.material} ساخته شده‌اند. پیش از ارسال، کیفیت هر قطعه را بررسی می‌کنیم. اگر مشکلی دیدید، تا ${RETURN_DAYS} پس از دریافت می‌توانید طبق شرایط بازگشت، آن را رایگان برگردانید.`,
      },
      {
        q: 'اگر پوستم به نیکل حساس باشد، می‌توانم از این زیورآلات استفاده کنم؟',
        a: 'بله، همه‌ی قطعات لوکسرا از آلیاژ بدون نیکل ساخته شده‌اند.',
      },
      {
        q: 'چطور از جواهرم نگهداری کنم؟',
        a: 'نگذارید قطعه با عطر، کرم یا مواد شیمیایی تماس پیدا کند. پس از هر بار استفاده، آن را با پارچه‌ی نرم میکروفایبر پاک کنید و در کیف پارچه‌ای جداگانه بگذارید.',
      },
    ],
  },
  {
    id: 'faq-returns',
    title: 'بازگشت و تعویض',
    icon: 'refresh',
    items: [
      {
        id: 'returns',
        q: 'آیا می‌توانم محصول را برگردانم؟',
        a: `بله. تا ${RETURN_DAYS} پس از دریافت، اگر قطعه سالم باشد، پلاک داشته باشد و در بسته‌بندی اصلی باشد، می‌توانید آن را برگردانید. پس از ${RETURN_DAYS} امکان پذیرش مرجوعی وجود ندارد.`,
      },
      {
        q: 'چه مواردی شامل بازگشت نمی‌شود؟',
        // Read from the same list as the Shipping page and the Terms, so the three can't drift.
        a: `${RETURN_EXCLUDED.slice(0, -1).join('، ')} و ${RETURN_EXCLUDED[RETURN_EXCLUDED.length - 1]}.`,
      },
      {
        q: 'بعد از بازگشت کالا، چه زمانی پولم را پس می‌گیرم؟',
        a: 'پس از اینکه انبار وضعیت کالا را تأیید کرد، مبلغ را ظرف ۳ تا ۵ روز کاری به همان کارت یا کیف پولی که با آن پرداخت کرده‌اید برمی‌گردانیم.',
      },
    ],
  },
]

const AccordionItem = memo<{ q: string; a: string; id?: string }>(({ q, a, id }) => {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  // A deep link (/faq#delivery) opens its answer, on load and when the hash changes.
  useEffect(() => {
    if (!id) return
    const sync = () => {
      if (window.location.hash !== `#${id}`) return
      setOpen(true)
      // The browser's own jump ran before the page settled; land on the answer again.
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }))
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [id])

  // A closed answer is hidden="until-found": out of the accessibility tree and Tab order, yet
  // find-in-page can still reach it, and `beforematch` opens the item when it does. React
  // writes `hidden` as a plain boolean, so the attribute is set here by hand. Browsers without
  // until-found treat it as plain `hidden`, which is still correct.
  const panelRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const settledRef = useRef(false)
  useEffect(() => {
    const body = bodyRef.current
    if (!body) return
    const onMatch = () => setOpen(true)
    body.addEventListener('beforematch', onMatch)
    return () => body.removeEventListener('beforematch', onMatch)
  }, [])
  useEffect(() => {
    const body = bodyRef.current
    const panel = panelRef.current
    if (!body || !panel) return
    if (open) {
      body.removeAttribute('hidden')
      settledRef.current = true
      return
    }
    const hide = () => body.setAttribute('hidden', 'until-found')
    if (!settledRef.current) {
      settledRef.current = true
      hide()
      return
    }
    // Closing: let the height transition finish before the content disappears.
    const onEnd = (e: TransitionEvent) => {
      if (e.target === panel) hide()
    }
    panel.addEventListener('transitionend', onEnd)
    const t = window.setTimeout(hide, 600)
    return () => {
      panel.removeEventListener('transitionend', onEnd)
      window.clearTimeout(t)
    }
  }, [open])

  return (
    <div
      id={id}
      className={`scroll-mt-28 rounded-[var(--radius)] ring-1 transition-[background-color,box-shadow] duration-[var(--dur-fast)] ${
        open
          ? 'bg-surface ring-copper/30 shadow-[var(--shadow-soft)]'
          : 'bg-surface/60 ring-rule hover:bg-surface'
      }`}
    >
      <button
        className="w-full flex items-center justify-between gap-4 min-h-14 px-[clamp(16px,2vw,24px)] py-4 font-heading font-medium text-[16px] leading-[1.6] text-start text-ink"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
      >
        <span>{q}</span>
        <span
          aria-hidden="true"
          className={`shrink-0 w-8 h-8 rounded-full grid place-items-center transition-[transform,background-color,color] duration-[var(--dur-panel)] ease-[var(--ease-lux)] motion-reduce:transition-none ${
            open ? 'rotate-45 bg-copper-dark text-bg' : 'bg-bg ring-1 ring-rule text-copper-dark'
          }`}
        >
          <Icon name="plus" size={16} strokeWidth={1.8} />
        </span>
      </button>
      {/*
        Answer stays in the DOM always (collapsed via grid-rows) so it is in the server-rendered
        HTML for crawlers; hidden="until-found" (set above) keeps a closed answer out of screen
        readers and Tab without hiding it from find-in-page.
      */}
      <div
        ref={panelRef}
        id={panelId}
        className={`grid transition-[grid-template-rows] duration-[var(--dur-panel)] ease-[var(--ease-lux)] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div ref={bodyRef} className="overflow-hidden">
          <div className="text-[15px] leading-[1.95] text-ink-2 px-[clamp(16px,2vw,24px)] pb-5 -mt-1 me-12">
            {a}
          </div>
        </div>
      </div>
    </div>
  )
})

/** Published server-side by pages/faq.astro, from the same questions the page shows. */
export const FAQ_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: SECTIONS.flatMap((s) => s.items).map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
}

const matches = (item: FaqItem, q: string) =>
  !q || normalizeQuery(`${item.q} ${item.a}`).includes(q)

const FaqPage: FC = () => {
  usePageMeta(STATIC_META.faq)
  const [query, setQuery] = useState('')
  const q = normalizeQuery(query)
  // Following a deep link (/faq#size) must not land on an answer the search has hidden.
  useEffect(() => {
    const clear = () => setQuery('')
    window.addEventListener('hashchange', clear)
    return () => window.removeEventListener('hashchange', clear)
  }, [])
  // Filtering only hides items: every question stays in the server HTML for crawlers.
  const visible = useMemo(
    () => SECTIONS.map((sec) => sec.items.filter((item) => matches(item, q)).length),
    [q],
  )
  const total = visible.reduce((a, b) => a + b, 0)

  return (
    <div className="pb-[clamp(56px,7vw,100px)]">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'پرسش‌های متداول' }]} />
      <div className="max-w-[var(--maxw)] mx-auto px-[var(--pad)]">
        {/* ── Header + search ── */}
        <header className="pt-6 md:pt-10 pb-[clamp(28px,3.5vw,48px)] flex flex-col items-start gap-4 max-w-[760px] animate-rise">
          <span className="kicker">پرسش‌های متداول</span>
          <h1 className="font-heading font-bold text-[clamp(32px,4.4vw,54px)] leading-[1.15] m-0 text-ink [text-wrap:balance] [&_em]:not-italic [&_em]:font-normal [&_em]:text-copper-dark">
            راهنمای خرید <em>از لوکسرا</em>
          </h1>
          <p className="m-0 text-ink-2 text-[16px] leading-[1.95] max-w-[56ch]">
            برای پیدا کردن پاسخ، یک موضوع را انتخاب کنید یا واژه‌ای مثل «ارسال» را جست‌وجو کنید.
          </p>
          <div role="search" className="relative w-full max-w-[560px] mt-2">
            <label htmlFor="faq-search" className="sr-only">
              جست‌وجو در پرسش‌ها و پاسخ‌ها
            </label>
            <Icon
              name="search"
              size={18}
              className="absolute top-1/2 -translate-y-1/2 start-4 text-muted pointer-events-none"
            />
            <input
              id="faq-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="مثلاً: ارسال، سایز، بازگشت…"
              autoComplete="off"
              className="w-full min-h-14 ps-12 pe-4 rounded-full bg-surface ring-1 ring-field text-[16px] text-ink outline-none transition-shadow duration-[var(--dur-fast)] focus:ring-2 focus:ring-ink placeholder:text-muted [&::-webkit-search-cancel-button]:cursor-pointer"
            />
          </div>
          <p aria-live="polite" className="m-0 min-h-6 text-[13px] text-muted">
            {q ? `${toFa(total)} پرسش پیدا شد` : ''}
          </p>
        </header>

        <div className="grid grid-cols-[280px_minmax(0,1fr)] gap-[clamp(24px,4vw,64px)] items-start max-[960px]:grid-cols-1">
          {/* ── Categories (a plain box: the nav inside is the landmark) ── */}
          <div className="sticky top-[110px] max-[960px]:static flex flex-col gap-4">
            <nav
              aria-label="دسته‌های پرسش"
              className="rounded-[var(--radius-lg)] bg-surface ring-1 ring-rule p-3 max-[960px]:p-0 max-[960px]:bg-transparent max-[960px]:ring-0"
            >
              <ul className="m-0 p-0 list-none flex flex-col max-[960px]:flex-row max-[960px]:gap-2 max-[960px]:overflow-x-auto max-[960px]:scrollbar-none max-[960px]:-mx-[var(--pad)] max-[960px]:px-[var(--pad)]">
                {SECTIONS.map((sec, i) => (
                  <li key={sec.id} className="shrink-0">
                    <a
                      href={`#${sec.id}`}
                      className={`flex items-center gap-3 min-h-12 px-3 rounded-[var(--radius-sm)] text-[14.5px] text-ink-2 transition-colors duration-[var(--dur-fast)] hover:bg-bg hover:text-ink max-[960px]:min-h-11 max-[960px]:rounded-full max-[960px]:bg-surface max-[960px]:ring-1 max-[960px]:ring-rule max-[960px]:pe-4 ${
                        visible[i] ? '' : 'opacity-40'
                      }`}
                    >
                      <span className="w-8 h-8 shrink-0 rounded-full bg-copper/10 grid place-items-center text-copper-dark max-[960px]:w-7 max-[960px]:h-7">
                        <Icon name={sec.icon} size={15} />
                      </span>
                      <span className="flex-1 whitespace-nowrap">{sec.title}</span>
                      <span className="text-[12px] text-muted [font-feature-settings:'tnum']">
                        {toFa(visible[i])}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <a
              href="/contact"
              className="group max-[960px]:hidden rounded-[var(--radius-lg)] section-band ring-1 ring-rule p-5 flex flex-col gap-2 transition-colors duration-[var(--dur-fast)] hover:ring-copper/40"
            >
              <span className="flex items-center gap-2 font-heading font-bold text-[16px] text-ink">
                <Icon name="message" size={17} className="text-copper-dark" />
                به راهنمایی بیشتری نیاز دارید؟
              </span>
              <span className="text-[13.5px] leading-[1.75] text-ink-2">
                تیم پشتیبانی هر روز از {SUPPORT_HOURS_FA} در واتس‌اپ و تلفن پاسخگوست.
              </span>
              <span className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-plum mt-1">
                تماس با ما
                <Icon
                  name="arrow-left"
                  size={14}
                  className="transition-transform duration-[var(--dur-fast)] group-hover:-translate-x-1"
                />
              </span>
            </a>
          </div>

          {/* ── Questions ── */}
          <div className="flex flex-col gap-[clamp(32px,4vw,52px)] min-w-0">
            {SECTIONS.map((sec, i) => (
              <section
                key={sec.id}
                id={sec.id}
                aria-labelledby={`${sec.id}-title`}
                className={`scroll-mt-28 ${visible[i] ? '' : 'hidden'}`}
              >
                <h2
                  id={`${sec.id}-title`}
                  className="flex items-center gap-3 font-heading font-bold text-[clamp(20px,2vw,24px)] m-0 mb-4 text-ink"
                >
                  <span className="w-10 h-10 shrink-0 rounded-full bg-copper/10 grid place-items-center text-copper-dark">
                    <Icon name={sec.icon} size={18} />
                  </span>
                  {sec.title}
                </h2>
                <div className="flex flex-col gap-2.5">
                  {sec.items.map((item) => (
                    <div key={item.q} className={matches(item, q) ? '' : 'hidden'}>
                      <AccordionItem q={item.q} a={item.a} id={item.id} />
                    </div>
                  ))}
                </div>
              </section>
            ))}

            {total === 0 && (
              <div className="flex flex-col items-center text-center gap-3 py-12 px-6 rounded-[var(--radius-lg)] bg-surface ring-1 ring-rule">
                <span className="w-14 h-14 rounded-full bg-copper/10 grid place-items-center text-copper-dark">
                  <Icon name="search" size={22} />
                </span>
                <h2 className="font-heading font-bold text-[20px] m-0 text-ink">
                  پرسشی با این عبارت پیدا نشد
                </h2>
                <p className="m-0 text-[14.5px] text-ink-2 max-w-[42ch] leading-[1.8]">
                  عبارت کوتاه‌تری را امتحان کنید یا از پشتیبانی بپرسید.
                </p>
                <div className="flex gap-2 flex-wrap justify-center mt-2">
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="inline-flex items-center min-h-11 px-5 rounded-full ring-1 ring-ink text-[14px] text-ink transition-colors duration-[var(--dur-fast)] hover:bg-ink hover:text-bg"
                  >
                    نمایش همه‌ی پرسش‌ها
                  </button>
                  <a
                    href="/contact"
                    className="inline-flex items-center min-h-11 px-5 rounded-full bg-ink text-bg text-[14px] transition-colors duration-[var(--dur-fast)] hover:bg-plum"
                  >
                    تماس با ما
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── CTA ── */}
        <aside className="mt-[clamp(40px,5vw,72px)] relative overflow-hidden rounded-[var(--radius-xl)] bg-ink text-bg p-[clamp(28px,4vw,56px)] flex items-center justify-between gap-6 max-[640px]:flex-col max-[640px]:items-start">
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none bg-[radial-gradient(50%_80%_at_90%_0%,var(--lx-glow-1),transparent_70%)]"
          />
          <div className="relative flex flex-col gap-2">
            <h2 className="font-heading font-bold text-[clamp(22px,2.6vw,32px)] m-0">
              پاسخ پرسشتان را پیدا نکردید؟
            </h2>
            <p className="m-0 text-[15px] leading-[1.8] opacity-75">
              تیم پشتیبانی ما در واتس‌اپ و تلفن پاسخگوست.
            </p>
          </div>
          <a
            href="/contact"
            className="relative inline-flex items-center gap-2.5 min-h-12 px-6 rounded-full bg-bg text-ink text-[15px] font-medium shrink-0 transition-colors duration-[var(--dur-fast)] hover:bg-copper-2 hover:text-bg max-[640px]:w-full max-[640px]:justify-center"
          >
            تماس با ما
            <Icon name="arrow-left" size={16} />
          </a>
        </aside>
      </div>
    </div>
  )
}

export default FaqPage
