import { usePageMeta } from '../../hooks/usePageMeta'
import { useCallback, useState, type FC } from 'react'
import NazarkadeBadge from '../../components/shared/NazarkadeBadge'
import { BTN_CLS, BTN_GHOST_CLS } from '../../components/ui/Button'
import PageHeader from '../../components/shared/PageHeader'
import Icon from '../../components/icons/Icon'
import { ABOUT_DESCRIPTION, CLAIMS } from '../../data/claims'
import { RETURN_DAYS } from '../../data/claims'

const VALUES = [
  {
    num: '۰۱',
    title: 'انتخاب دقیق',
    body: 'هر قطعه‌ای که در لوکسرا می‌فروشیم از میان صدها گزینه انتخاب شده. کیفیت روکش، ایمنی پوست، و ماندگاری طرح — سه معیار اصلی ما برای انتخاب هستند.',
  },
  {
    num: '۰۲',
    title: 'بدون نیکل',
    body: 'تمام قطعات موجود در لوکسرا از آلیاژ بدون نیکل ساخته شده‌اند. اگر پوست حساس دارید یا قبلاً از زیورآلات ارزان دچار حساسیت شده‌اید، اینجا جای مطمئنی برای خرید است.',
  },
  {
    num: '۰۳',
    title: 'خرید مطمئن',
    body: `تا ${RETURN_DAYS} پس از دریافت، اگر نظرتان عوض شد قطعه را بدون هزینه بازمی‌گردانیم. همه‌ی قطعات از آلیاژ بدون نیکل با روکش ماندگار ساخته می‌شوند — همین تعهد به کیفیت ما را از بازار پر از جنس بی‌کیفیت متمایز می‌کند.`,
  },
]

const STATS = [
  { value: '۳ آزمون', label: 'آب، عرق و عطر، پیش از ورود هر طرح' },
  { value: RETURN_DAYS, label: 'بازگشت رایگان' },
  { value: '۱۰ تا ۲۲', label: 'پشتیبانی هر روز هفته' },
  { value: 'سراسر ایران', label: 'ارسال با کد رهگیری' },
]

const AboutPage: FC = () => {
  usePageMeta({
    title: 'درباره لوکسرا؛ فروشگاه جواهرات فانتزی',
    description: ABOUT_DESCRIPTION,
  })
  const [showReviews, setShowReviews] = useState(true)
  const hideReviews = useCallback(() => setShowReviews(false), [])
  return (
    <div className="max-w-[1480px] mx-auto px-[clamp(20px,4vw,56px)] pb-[100px]">
      <div className="-mx-[clamp(20px,4vw,56px)] mb-10 border-b border-rule">
        <PageHeader
          crumbs={[{ label: 'درباره‌ی ما' }]}
          title="درباره‌ی لوکسرا"
          description={`لوکسرا فروشگاه ${CLAIMS.kind} است. ${CLAIMS.curator}`}
        />
      </div>

      {/* Split */}
      <div className="grid grid-cols-[1.2fr_1fr] gap-20 items-start mb-[72px] max-[900px]:grid-cols-1 max-[900px]:gap-10">
        <div>
          <h2 className="font-heading font-bold text-[clamp(28px,3vw,44px)] m-0 mb-5 text-ink">
            چرا لوکسرا؟
          </h2>
          <p className="text-[15px] leading-[1.9] text-ink-2 m-0 mb-4">
            بازار جواهرات فانتزی ایران پر از محصولاتی است که سریع رنگ می‌دهند، پوست را حساس می‌کنند،
            یا با تصویر و توضیحاتشان فرق دارند. لوکسرا با این مشکل شروع شد.
          </p>
          <p className="text-[15px] leading-[1.9] text-ink-2 m-0 mb-4">
            هر طرحی که در لوکسرا می‌فروشیم پیش از ورود به فهرست، آزمایش می‌شود. نمونه‌ها استفاده
            می‌شوند، با آب و عرق و عطر تست می‌شوند، و اگر استاندارد ما را نداشتند، نمی‌آیند.
          </p>
          <p className="text-[15px] leading-[1.9] text-ink-2 m-0 mb-4">
            نتیجه؟ یک مجموعه‌ی کوچک اما قابل اعتماد از جواهراتی که می‌توانید با خیال راحت بخرید،
            بپوشید، و هدیه بدهید.
          </p>
          <a href="/category/new" className={`${BTN_CLS} mt-2`}>
            مشاهده‌ی محصولات
            <span className="arr">
              <Icon name="arrow-left" size={16} />
            </span>
          </a>
        </div>
        <div className="sticky top-[120px] max-[900px]:static">
          <div className="bg-plate px-9 py-12 flex flex-col items-center gap-7">
            <div aria-hidden="true">
              <svg viewBox="0 0 200 200" fill="none" className="w-[120px] h-[120px]">
                <circle cx="100" cy="100" r="70" stroke="var(--rule)" strokeWidth="1" />
                <circle
                  cx="100"
                  cy="100"
                  r="45"
                  stroke="var(--plum)"
                  strokeWidth="0.75"
                  strokeDasharray="4 3"
                />
                <circle cx="100" cy="55" r="8" fill="var(--plum)" opacity="0.15" />
                <circle cx="100" cy="55" r="4" fill="var(--plum)" opacity="0.4" />
                <line x1="100" y1="63" x2="100" y2="145" stroke="var(--rule)" strokeWidth="0.75" />
              </svg>
            </div>
            <p className="font-body text-[18px] text-ink-2 text-center m-0 leading-[1.7]">
              «جواهر فانتزی خوب نباید تعریف پنهانی داشته باشد.»
            </p>
          </div>
        </div>
      </div>

      {/* Values */}
      <div className="mb-16 pt-14 border-t border-rule">
        <span className="font-body text-[13px] text-muted mb-9 block">ارزش‌های ما</span>
        {VALUES.map((v) => (
          <div key={v.num} className="grid grid-cols-[56px_1fr] gap-6 py-7 border-b border-rule">
            <span className="font-body text-[13px] text-muted tracking-[.12em] pt-1">{v.num}</span>
            <div>
              <h3 className="font-body font-medium text-[17px] m-0 mb-2 text-ink">{v.title}</h3>
              <p className="text-sm leading-[1.85] text-ink-2 m-0">{v.body}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 border border-rule mb-16 max-[900px]:grid-cols-2 max-[640px]:grid-cols-2">
        {STATS.map((s, idx) => (
          <div
            key={s.label}
            className={`py-9 px-6 text-center border-rule ${idx > 0 ? 'border-s' : ''} ${idx % 2 === 0 ? 'max-[900px]:border-s-0' : ''} ${idx < 2 ? 'max-[900px]:border-b' : ''}`}
          >
            <strong className="block font-heading text-[clamp(28px,3vw,40px)] text-ink mb-1.5 not-italic">
              {s.value}
            </strong>
            <span className="text-[13px] text-muted">{s.label}</span>
          </div>
        ))}
      </div>

      {/* Reviews (Nazarkade) — the whole block disappears if the badge can't load */}
      {showReviews && (
        <div className="flex items-center justify-between gap-10 border border-rule py-9 px-[clamp(24px,4vw,48px)] mb-16 max-[640px]:flex-col max-[640px]:text-center max-[640px]:gap-6">
          <div className="max-w-[560px]">
            <span className="font-body text-[13px] text-muted mb-3 block">نظر مشتریان</span>
            <h2 className="font-heading font-bold text-[clamp(22px,2.4vw,30px)] m-0 mb-3 text-ink">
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
      )}

      {/* CTA band */}
      <div className="text-center bg-plate py-14 px-[clamp(20px,4vw,56px)] -mx-[clamp(20px,4vw,56px)] -mb-[100px] mt-16 max-[640px]:py-11">
        <p className="font-heading font-bold text-[clamp(28px,3vw,44px)] m-0 mb-3 text-ink">
          سوال دارید؟
        </p>
        <p className="text-ink-2 text-[15px] m-0 mb-7">
          لوکسرا از تهران به سراسر ایران ارسال می‌کند و تیم پشتیبانی روزانه از ساعت ۱۰ تا ۲۲ پاسخگوی
          شماست.
        </p>
        <div className="flex gap-3 justify-center flex-wrap">
          <a href="/contact" className={BTN_CLS}>
            تماس با ما{' '}
            <span className="arr">
              <Icon name="arrow-left" size={16} />
            </span>
          </a>
          <a href="/faq" className={BTN_GHOST_CLS}>
            سوالات متداول
          </a>
        </div>
      </div>
    </div>
  )
}

export default AboutPage
