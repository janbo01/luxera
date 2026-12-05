import { usePageMeta } from '../../hooks/usePageMeta'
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
import { CLAIMS } from '../../data/claims'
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
          تصاویر محصولات نمایانگر ظاهر واقعی هستند اما ممکن است بسته به نور و صفحه‌نمایش تفاوت جزئی
          داشته باشد.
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
          از بخش سفارش‌ها همان سفارش را پرداخت کنید؛ تا پرداخت انجام نشود، سفارش ارسال نمی‌شود.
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
        توضیح داده شده است. مسئولیت آدرس اشتباه وارد شده توسط مشتری بر عهده‌ی خریدار است.
      </p>
    ),
  },
  {
    id: 'returns',
    title: 'بازگشت و استرداد',
    body: (
      <>
        <p className={P}>
          {CLAIMS.returns}: {CLAIMS.returnsDetail}؛ هزینه‌ی ارسال برگشتی بر عهده‌ی لوکسرا است. شرایط
          کامل در{' '}
          <a href="/shipping#returns" className={POLICY_LINK}>
            صفحه‌ی ارسال و بازگشت
          </a>{' '}
          آمده است. این موارد مشمول بازگشت نیست:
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
    body: 'محصولات لوکسرا فلز یا سنگ قیمتی واقعی ندارند و همین را صادقانه می‌گوییم.',
  },
  {
    icon: 'tag',
    title: 'قیمت سفارش ثابت است',
    body: 'قیمت‌ها به تومان و با مالیات‌اند؛ سفارش ثبت‌شده با تغییر قیمت عوض نمی‌شود.',
  },
  {
    icon: 'refresh',
    title: CLAIMS.returns,
    body: 'هزینه‌ی ارسال برگشتی بر عهده‌ی لوکسراست؛ در بسته‌بندی اصلی.',
  },
  {
    icon: 'card',
    title: 'پرداخت امن',
    body: 'پرداخت از درگاه بانکی مجاز؛ اگر سفارشی لغو شود، مبلغ کامل برمی‌گردد.',
  },
]

const TermsPage: FC = () => {
  usePageMeta({
    title: 'شرایط استفاده',
    description: 'شرایط و ضوابط استفاده از فروشگاه لوکسرا — قوانین خرید، بازگشت کالا و مسئولیت‌ها.',
  })
  return (
    <PolicyPage
      crumb="شرایط استفاده"
      kicker="شرایط استفاده"
      title={
        <>
          شرایط و ضوابط؛ <em>روشن و بی‌ابهام.</em>
        </>
      }
      lead="قوانین خرید از لوکسرا، از ثبت سفارش و پرداخت تا ارسال و بازگشت کالا. پیش از خرید، چند دقیقه وقت بگذارید و بخوانید."
      updated="اردیبهشت ۱۴۰۵"
      highlights={HIGHLIGHTS}
      sections={SECTIONS}
    />
  )
}

export default TermsPage
