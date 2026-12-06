import { usePageMeta } from '../../hooks/usePageMeta'
import { STATIC_META } from './meta'
import type { FC } from 'react'
import {
  PolicyPage,
  type PolicyHighlight,
  MailLink,
  POLICY_LI as LI,
  POLICY_LINK,
  POLICY_P as P,
  POLICY_UL as UL,
  type PolicySection,
} from '../../components/shared/PolicySections'
import { CLAIMS, RETURN_DAYS } from '../../data/claims'
import { RETURN_EXCLUDED } from '../../data/returns'

const SECTIONS: PolicySection[] = [
  {
    id: 'accept',
    title: 'پذیرش شرایط',
    body: (
      <p className={P}>
        با استفاده از وب‌سایت لوکسرا (luxera.ir) و انجام خرید، این شرایط و ضوابط را می‌پذیرید. اگر
        با هر بخشی موافق نیستید، از خرید خودداری کنید.
      </p>
    ),
  },
  {
    id: 'products',
    title: 'محصولات و قیمت‌ها',
    body: (
      <ul className={UL}>
        <li className={LI}>
          تمام محصولات لوکسرا جواهرات فانتزی هستند و شامل فلزات قیمتی یا سنگ‌های قیمتی واقعی
          نمی‌شوند.
        </li>
        <li className={LI}>قیمت‌ها به تومان و شامل مالیات بر ارزش افزوده هستند.</li>
        <li className={LI}>
          لوکسرا حق تغییر قیمت را در هر زمان بدون اطلاع قبلی دارد، اما قیمت سفارش‌های ثبت‌شده تغییر
          نمی‌کند.
        </li>
        <li className={LI}>
          تصاویر، ظاهر واقعی محصولات را نشان می‌دهند. نور و تنظیمات صفحه‌نمایش ممکن است باعث شود
          محصول در تصویر کمی متفاوت به نظر برسد.
        </li>
      </ul>
    ),
  },
  {
    id: 'orders',
    title: 'سفارش و پرداخت',
    body: (
      <ul className={UL}>
        <li className={LI}>ثبت سفارش به منزله‌ی قرارداد خرید است.</li>
        <li className={LI}>پرداخت از طریق درگاه‌های بانکی مجاز انجام می‌شود.</li>
        <li className={LI}>
          اگر پرداخت ناموفق باشد، سفارش در حساب شما با وضعیت «در انتظار پرداخت» می‌ماند و می‌توانید
          در بخش «سفارش‌ها» پرداخت را دوباره انجام دهید. سفارش فقط پس از پرداخت ارسال می‌شود.
        </li>
        <li className={LI}>
          لوکسرا حق لغو سفارش در شرایط استثنایی (اتمام موجودی، خطای قیمت) را دارد و مبلغ کامل
          استرداد می‌شود.
        </li>
      </ul>
    ),
  },
  {
    id: 'shipping',
    title: 'ارسال',
    body: (
      <p className={P}>
        شرایط کامل ارسال در{' '}
        <a href="/shipping" className={POLICY_LINK}>
          صفحه‌ی ارسال و بازگشت
        </a>{' '}
        توضیح داده شده است. مسئولیت درستی نشانی‌ای که هنگام خرید وارد می‌کنید، با شماست.
      </p>
    ),
  },
  {
    id: 'returns',
    title: 'بازگشت و استرداد',
    body: (
      <>
        <p className={P}>
          تا {RETURN_DAYS} پس از دریافت می‌توانید کالا را در بسته‌بندی اصلی، رایگان برگردانید.
          لوکسرا هزینه‌ی ارسال برگشتی را می‌پردازد. شرایط کامل در{' '}
          <a href="/shipping#returns" className={POLICY_LINK}>
            صفحه‌ی ارسال و بازگشت
          </a>{' '}
          آمده است. موارد زیر مشمول بازگشت نیستند:
        </p>
        <ul className={UL}>
          {RETURN_EXCLUDED.map((t) => (
            <li key={t} className={LI}>
              {t}
            </li>
          ))}
        </ul>
      </>
    ),
  },
  {
    id: 'ip',
    title: 'حقوق مالکیت معنوی',
    body: (
      <p className={P}>
        تمام محتوای وب‌سایت لوکسرا شامل تصاویر، متن‌ها، لوگو و طراحی‌ها متعلق به لوکسرا یا
        تأمین‌کنندگان آن است. استفاده‌ی تجاری از محتوا بدون مجوز کتبی ممنوع است.
      </p>
    ),
  },
  {
    id: 'liability',
    title: 'محدودیت مسئولیت',
    body: (
      <p className={P}>
        لوکسرا در قبال خسارات غیرمستقیم ناشی از استفاده یا عدم دسترسی به وب‌سایت مسئولیتی ندارد.
        حداکثر مسئولیت لوکسرا در هر حادثه برابر مبلغ سفارش مربوطه است.
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'تغییر در شرایط',
    body: (
      <p className={P}>
        لوکسرا حق تغییر این شرایط را دارد. تغییرات عمده از طریق ایمیل اطلاع‌رسانی می‌شود. ادامه‌ی
        استفاده پس از اطلاع‌رسانی به منزله‌ی پذیرش است.
      </p>
    ),
  },
  {
    id: 'law',
    title: 'قانون حاکم',
    body: (
      <p className={P}>
        این شرایط تابع قوانین جمهوری اسلامی ایران است. اختلافات ابتدا از طریق مذاکره و سپس در مراجع
        قضایی تهران حل‌وفصل می‌شوند.
      </p>
    ),
  },
  {
    id: 'contact',
    title: 'تماس',
    body: (
      <p className={P}>
        برای سوال درباره‌ی این شرایط از طریق{' '}
        <a href="/contact" className={POLICY_LINK}>
          فرم تماس
        </a>{' '}
        یا آدرس ایمیل <MailLink email="legal@luxera.ir" /> با ما در ارتباط باشید.
      </p>
    ),
  },
]

const HIGHLIGHTS: PolicyHighlight[] = [
  {
    icon: 'spark',
    title: 'جواهرات فانتزی',
    body: 'در زیورآلات فانتزی لوکسرا از فلزات یا سنگ‌های قیمتی واقعی استفاده نمی‌شود.',
  },
  {
    icon: 'tag',
    title: 'قیمت سفارش ثابت است',
    body: 'قیمت‌ها به تومان و با احتساب مالیات بر ارزش افزوده‌اند. تغییر قیمت روی سفارش ثبت‌شده اثر ندارد.',
  },
  {
    icon: 'refresh',
    title: CLAIMS.returns,
    body: 'کالا را در بسته‌بندی اصلی برگردانید. هزینه‌ی ارسال برگشتی با لوکسراست.',
  },
  {
    icon: 'card',
    title: 'پرداخت امن',
    body: 'پرداخت از درگاه بانکی مجاز؛ اگر سفارشی لغو شود، مبلغ کامل برمی‌گردد.',
  },
]

const TermsPage: FC = () => {
  usePageMeta(STATIC_META.terms)
  return (
    <PolicyPage
      crumb="شرایط استفاده"
      kicker="شرایط استفاده"
      title={
        <>
          شرایط و ضوابط <em>خرید از لوکسرا</em>
        </>
      }
      lead="پیش از ثبت سفارش، شرایط پرداخت، ارسال و بازگشت کالا و مسئولیت‌های خریدار و فروشگاه را بخوانید."
      updated="اردیبهشت ۱۴۰۵"
      highlights={HIGHLIGHTS}
      sections={SECTIONS}
    />
  )
}

export default TermsPage
