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

const SECTIONS: PolicySection[] = [
  {
    id: 'collect',
    title: 'اطلاعاتی که جمع‌آوری می‌کنیم',
    body: (
      <>
        <p className={P}>هنگام خرید یا ثبت‌نام، اطلاعات زیر را دریافت می‌کنیم:</p>
        <ul className={UL}>
          <li className={LI}>نام، آدرس ایمیل، شماره تلفن</li>
          <li className={LI}>آدرس تحویل</li>
          <li className={LI}>
            اطلاعات پرداخت (پردازش توسط درگاه مجاز؛ ما اطلاعات کارت را ذخیره نمی‌کنیم)
          </li>
          <li className={LI}>تاریخچه‌ی سفارش‌ها</li>
        </ul>
        <p className={P}>
          همچنین به‌صورت خودکار اطلاعاتی مانند آدرس IP، نوع مرورگر، و صفحاتی که بازدید می‌کنید
          جمع‌آوری می‌شود، صرفاً برای بهبود تجربه‌ی کاربری.
        </p>
      </>
    ),
  },
  {
    id: 'use',
    title: 'چرا از اطلاعات شما استفاده می‌کنیم',
    body: (
      <ul className={UL}>
        <li className={LI}>پردازش و ارسال سفارش‌ها</li>
        <li className={LI}>ارسال تأیید سفارش و کد رهگیری</li>
        <li className={LI}>پاسخ به درخواست‌های پشتیبانی</li>
        <li className={LI}>بهبود محصولات و تجربه‌ی خرید</li>
        <li className={LI}>ارسال پیشنهادها و تخفیف‌ها، فقط اگر رضایت داده باشید</li>
      </ul>
    ),
  },
  {
    id: 'sharing',
    title: 'اشتراک‌گذاری اطلاعات',
    body: (
      <>
        <p className={P}>
          اطلاعات شخصی شما را به هیچ شخص ثالثی برای اهداف تبلیغاتی نمی‌فروشیم. اطلاعات تنها در موارد
          زیر به اشخاص ثالث منتقل می‌شود:
        </p>
        <ul className={UL}>
          <li className={LI}>شرکت‌های حمل‌ونقل (فقط آدرس تحویل)</li>
          <li className={LI}>درگاه پرداخت مجاز (برای پردازش تراکنش)</li>
          <li className={LI}>الزامات قانونی</li>
        </ul>
      </>
    ),
  },
  {
    id: 'security',
    title: 'امنیت اطلاعات',
    body: (
      <p className={P}>
        تمام تبادل داده‌ها از طریق پروتکل HTTPS رمزگذاری می‌شود. اطلاعات کارت بانکی هرگز روی سرورهای
        ما ذخیره نمی‌شود و پردازش آن کاملاً توسط درگاه پرداخت مجاز انجام می‌شود.
      </p>
    ),
  },
  {
    id: 'cookies',
    title: 'کوکی‌ها',
    body: (
      <p className={P}>
        از کوکی‌های ضروری برای عملکرد سبد خرید و احراز هویت استفاده می‌کنیم. کوکی‌های تبلیغاتی یا
        ردیابی شخص ثالث بدون رضایت صریح شما فعال نمی‌شوند.
      </p>
    ),
  },
  {
    id: 'rights',
    title: 'حقوق شما',
    body: (
      <>
        <p className={P}>شما حق دارید:</p>
        <ul className={UL}>
          <li className={LI}>به اطلاعات ذخیره‌شده درباره‌ی خود دسترسی داشته باشید</li>
          <li className={LI}>درخواست اصلاح یا حذف اطلاعات بدهید</li>
          <li className={LI}>از دریافت ایمیل‌های بازاریابی انصراف بدهید</li>
          <li className={LI}>نسخه‌ای از داده‌های خود را برای انتقال درخواست کنید</li>
        </ul>
        <p className={P}>
          برای هر یک از این درخواست‌ها از طریق{' '}
          <a href="/contact" className={POLICY_LINK}>
            صفحه‌ی تماس با ما
          </a>{' '}
          در ارتباط باشید.
        </p>
      </>
    ),
  },
  {
    id: 'retention',
    title: 'نگهداری اطلاعات',
    body: (
      <p className={P}>
        اطلاعات حساب کاربری تا زمانی که حساب فعال است نگهداری می‌شود. اطلاعات سفارش‌ها برای مقاصد
        حسابداری و قانونی حداقل ۵ سال نگهداری می‌شود.
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'تغییرات در این سیاست',
    body: (
      <p className={P}>
        در صورت تغییر عمده در این سیاست، از طریق ایمیل یا اطلاعیه در سایت به شما اطلاع داده می‌شود.
        ادامه‌ی استفاده از سایت پس از اطلاع‌رسانی به منزله‌ی پذیرش تغییرات است.
      </p>
    ),
  },
  {
    id: 'contact',
    title: 'تماس',
    body: (
      <p className={P}>
        برای هرگونه سوال درباره‌ی حریم خصوصی یا درخواست دسترسی به اطلاعاتتان، از طریق{' '}
        <a href="/contact" className={POLICY_LINK}>
          فرم تماس
        </a>{' '}
        یا آدرس ایمیل <MailLink email="privacy@luxera.ir" /> با ما در ارتباط باشید.
      </p>
    ),
  },
]

const HIGHLIGHTS: PolicyHighlight[] = [
  {
    icon: 'tag',
    title: 'اطلاعات شما فروشی نیست',
    body: 'اطلاعات شخصی‌تان را برای تبلیغات به هیچ شخص ثالثی نمی‌فروشیم.',
  },
  {
    icon: 'card',
    title: 'اطلاعات کارت ذخیره نمی‌شود',
    body: 'پرداخت کاملاً در درگاه بانکی مجاز انجام می‌شود، نه روی سرورهای ما.',
  },
  {
    icon: 'lock',
    title: 'ارتباط رمزگذاری‌شده',
    body: 'تمام تبادل داده‌ها از طریق پروتکل HTTPS رمزگذاری می‌شود.',
  },
  {
    icon: 'shield',
    title: 'بدون ردیابی تبلیغاتی',
    body: 'کوکی‌های تبلیغاتی یا ردیابی شخص ثالث بدون رضایت شما فعال نمی‌شوند.',
  },
]

const PrivacyPage: FC = () => {
  usePageMeta({
    title: 'حریم خصوصی و سیاست داده‌های لوکسرا',
    description: 'سیاست حفظ حریم خصوصی لوکسرا — نحوه جمع‌آوری، استفاده و حفاظت از اطلاعات شما.',
  })
  return (
    <PolicyPage
      crumb="حریم خصوصی"
      kicker="حریم خصوصی"
      title={
        <>
          سیاست حریم خصوصی؛ <em>اطلاعات شما امانت است.</em>
        </>
      }
      lead="در این صفحه توضیح می‌دهیم چه اطلاعاتی از شما می‌گیریم، چرا، با چه کسی به اشتراک می‌گذاریم و چه حقوقی دارید."
      updated="اردیبهشت ۱۴۰۵"
      highlights={HIGHLIGHTS}
      sections={SECTIONS}
    />
  )
}

export default PrivacyPage
