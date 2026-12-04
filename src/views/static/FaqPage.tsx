import { usePageMeta } from '../../hooks/usePageMeta'
import { useEffect, useId, useRef, useState, memo, type FC } from 'react'
import { BTN_CLS } from '../../components/ui/Button'
import PageHeader from '../../components/shared/PageHeader'
import Icon from '../../components/icons/Icon'
import { FAQ_AUTHENTIC_ANSWER } from '../../data/claims'
import { RETURN_DAYS } from '../../data/claims'

interface FaqItem {
  q: string
  a: string
  /** Anchor for deep links (/faq#size) from the footer, product tabs and contact page. */
  id?: string
}

interface FaqSection {
  title: string
  items: FaqItem[]
}

const SECTIONS: FaqSection[] = [
  {
    title: 'خرید و سفارش',
    items: [
      {
        q: 'آیا محصولات لوکسرا اصل هستند؟',
        a: FAQ_AUTHENTIC_ANSWER,
      },
      {
        q: 'جنس محصولات از چیست؟',
        a: 'تمام محصولات لوکسرا جواهرات فانتزی هستند — آلیاژ بدون نیکل با روکش رنگی با کیفیت. ما هرگز ادعای فروش فلزات قیمتی یا سنگ‌های قیمتی واقعی نمی‌کنیم.',
      },
      {
        id: 'size',
        q: 'چطور مطمئن شوم سایز درست انتخاب کرده‌ام؟',
        a: `محصولاتی که سایزبندی دارند، در صفحه‌ی خود دکمه‌ی «راهنمای سایز» دارند؛ اگر سایز مدلی را آنجا ندیدید، پیش از خرید در واتس‌اپ از پشتیبانی بپرسید. برای گردنبند: با متر نواری اندازه‌ی گردن را بگیرید. اگر شک داشتید ۴۵ سانت برای اکثر افراد مناسب است. همچنین تا ${RETURN_DAYS} امکان تعویض وجود دارد.`,
      },
      {
        q: 'آیا می‌توانم قبل از خرید سوال بپرسم؟',
        a: 'بله. می‌توانید از طریق واتس‌اپ یا فرم تماس با تیم ما در ارتباط باشید و راهنمایی لازم را دریافت کنید.',
      },
    ],
  },
  {
    title: 'ارسال و تحویل',
    items: [
      {
        q: 'هزینه‌ی ارسال چقدر است؟',
        a: 'ارسال با همه‌ی روش‌ها (اسنپ‌باکس در تهران، تیپاکس و پست پیشتاز در سراسر ایران) پس‌کرایه است: هزینه‌ی ارسال به مبلغ سفارش اضافه نمی‌شود و آن را هنگام تحویل به مأمور ارسال می‌پردازید.',
      },
      {
        id: 'delivery',
        q: 'چقدر طول می‌کشد تا سفارشم برسد؟',
        a: 'تهران: با اسنپ‌باکس همان روز یا روز بعد، در بازه‌ی زمانی که خودتان انتخاب می‌کنید. سایر شهرها: تیپاکس ۲ تا ۳ روز کاری و پست پیشتاز ۳ تا ۵ روز کاری. برای ارسال‌های تیپاکس و پست کد رهگیری فرستاده می‌شود.',
      },
      {
        q: 'آیا به شهرستان‌ها هم ارسال می‌کنید؟',
        a: 'بله. با تیپاکس یا پست پیشتاز به همه‌ی شهرهای ایران ارسال می‌کنیم.',
      },
      {
        q: 'بسته‌بندی چگونه است؟',
        a: 'هر قطعه در جعبه‌ی مخصوص لوکسرا با کیف پارچه‌ای ارسال می‌شود. برای هدیه، در مرحله‌ی ارسال «بسته‌بندی هدیه» را انتخاب کنید: جعبه‌ی مخمل و کارت دست‌نویس با متن شما (۱۵ هزار تومان).',
      },
    ],
  },
  {
    title: 'کیفیت و ضمانت',
    items: [
      {
        q: 'کیفیت محصولات چگونه تضمین می‌شود؟',
        a: `همه قطعات از آلیاژ بدون نیکل با روکش مقاوم ساخته می‌شوند و پیش از ارسال آزمون کیفیت می‌شوند. در صورت مشاهده‌ی هرگونه مشکل، تا ${RETURN_DAYS} پس از دریافت امکان بازگشت رایگان وجود دارد.`,
      },
      {
        q: 'آیا محصولات برای پوست حساس مناسبند؟',
        a: 'بله. تمام محصولات از آلیاژ بدون نیکل ساخته شده‌اند. نیکل شایع‌ترین عامل حساسیت پوستی در جواهرات است و ما به‌طور جدی این معیار را بررسی می‌کنیم.',
      },
      {
        q: 'چطور از جواهرم نگهداری کنم؟',
        a: 'قطعه را با پارچه‌ی نرم میکروفایبر پس از هر استفاده پاک کنید. از تماس با عطر، کرم و مواد شیمیایی قبل از پوشیدن خودداری کنید. در کیف پارچه‌ای جداگانه نگهداری کنید.',
      },
    ],
  },
  {
    title: 'بازگشت و تعویض',
    items: [
      {
        id: 'returns',
        q: 'آیا می‌توانم محصول را برگردانم؟',
        a: `بله. تا ${RETURN_DAYS} پس از دریافت، اگر قطعه سالم باشد، پلاک داشته باشد و در بسته‌بندی اصلی باشد، می‌توانید آن را برگردانید. پس از ${RETURN_DAYS} امکان پذیرش مرجوعی وجود ندارد.`,
      },
      {
        q: 'چه مواردی شامل بازگشت نمی‌شود؟',
        a: 'قطعاتی که استفاده شده‌اند (آثار سایش، عطر، یا آسیب فیزیکی)، محصولاتی که پلاک آن‌ها جدا شده، و قطعاتی که به‌درخواست مشتری سفارشی‌سازی شده‌اند.',
      },
      {
        q: 'مبلغ بازگشتی کی به حسابم برمی‌گردد؟',
        a: 'پس از تأیید وضعیت کالا توسط انبار، مبلغ ظرف ۳ تا ۵ روز کاری به روش اولیه‌ی پرداخت (کارت یا کیف پول) برگشت داده می‌شود.',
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
    <div id={id} className="border-b border-rule scroll-mt-28">
      <button
        className={`w-full flex items-center justify-between gap-4 py-[18px] font-body text-[15px] text-start transition-colors ${open ? 'text-plum' : 'text-ink hover:text-plum'}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
      >
        <span>{q}</span>
        <span className="shrink-0 text-[18px] text-muted w-5 text-center" aria-hidden="true">
          {open ? '−' : '+'}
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
          <div className="text-sm leading-[1.9] text-ink-2 pb-5">{a}</div>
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

const FaqPage: FC = () => {
  usePageMeta({
    title: 'پرسش‌های متداول',
    description:
      'پاسخ سوالات رایج درباره خرید، ارسال، کیفیت محصولات و شرایط بازگشت در فروشگاه لوکسرا.',
  })
  return (
    <div className="max-w-[1480px] mx-auto px-[clamp(20px,4vw,56px)] pb-[100px]">
      <div className="-mx-[clamp(20px,4vw,56px)] mb-10 border-b border-rule">
        <PageHeader
          crumbs={[{ label: 'پرسش‌های متداول' }]}
          title="پرسش‌های متداول"
          description="پاسخ اکثر سوال‌ها اینجاست. اگر پیدا نکردید با ما تماس بگیرید."
        />
      </div>

      {/* FAQ body */}
      <div className="flex flex-col gap-14 mb-16">
        {SECTIONS.map((sec) => (
          <section key={sec.title}>
            <h2 className="font-heading font-bold text-[21px] m-0 mb-5 text-ink pb-3 border-b border-rule">
              {sec.title}
            </h2>
            <div className="flex flex-col">
              {sec.items.map((item) => (
                <AccordionItem key={item.q} q={item.q} a={item.a} id={item.id} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* CTA band */}
      <div className="text-center bg-plate py-14 px-[clamp(20px,4vw,56px)] -mx-[clamp(20px,4vw,56px)] -mb-[100px] mt-16 max-[640px]:py-11">
        <p className="font-heading font-bold text-[clamp(28px,3vw,44px)] m-0 mb-3 text-ink">
          جواب سوالتان را پیدا نکردید؟
        </p>
        <p className="text-ink-2 text-[15px] m-0 mb-7">
          تیم پشتیبانی ما در واتس‌اپ و تلفن پاسخگوست.
        </p>
        <a href="/contact" className={BTN_CLS}>
          تماس با ما{' '}
          <span className="arr">
            <Icon name="arrow-left" size={16} />
          </span>
        </a>
      </div>
    </div>
  )
}

export default FaqPage
