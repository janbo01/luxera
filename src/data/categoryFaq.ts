import { CLAIMS, RETURN_DAYS } from './claims'
import { DELIVERY_PROMISE } from './shipping'

export interface CategoryFaqItem {
  q: string
  a: string
  link?: { href: string; label: string }
}

/** How each category names its pieces in a sentence. */
const PLURAL: Record<string, string> = {
  necklaces: 'گردنبندهای',
  bracelets: 'دستبندهای',
  rings: 'انگشترهای',
  earrings: 'گوشواره‌های',
  sets: 'ست‌های',
  new: 'جواهرات',
  bridal: 'جواهرات عروس',
  mens: 'جواهرات مردانه',
}

/** Questions only one category's buyers ask. Answers restate the size guide and FAQ. */
const SPECIFIC: Record<string, CategoryFaqItem[]> = {
  necklaces: [
    {
      q: 'چه طولی برای گردنبند انتخاب کنم؟',
      a: 'گردنبند ۴۰ تا ۴۲ سانتی معمولاً نزدیک گردن می‌نشیند. برای دور گردن متوسط، ۴۵ سانتی‌متر انتخاب رایجی است. اگر چند گردنبند را با هم می‌اندازید، مدل‌های ۵۰ تا ۶۰ سانتی را هم ببینید. برای مقایسه، گردنبندی را که اندازه‌اش را دوست دارید باز کنید و طول آن را با متر بگیرید.',
      link: {
        href: '/blog/necklace-selection-face-shape-neck-length',
        label: 'انتخاب گردنبند بر اساس فرم صورت',
      },
    },
  ],
  rings: [
    {
      q: 'سایز انگشتر را چطور انتخاب کنم؟',
      a: `دور انگشتتان را با نوار کاغذ اندازه بگیرید یا قطر داخلی انگشتری را که اندازه‌تان است با خط‌کش بسنجید. عدد را با جدول سایز صفحه‌ی محصول مقایسه کنید. اگر سایز مدل دلخواهتان مشخص نیست، پیش از خرید در واتس‌اپ از پشتیبانی بپرسید. اگر اندازه مناسب نبود، تا ${RETURN_DAYS} پس از دریافت می‌توانید درخواست تعویض کنید.`,
    },
  ],
  bracelets: [
    {
      q: 'سایز دستبند را چطور انتخاب کنم؟',
      a: `دور مچ را با متر نواری اندازه بگیرید و با سایزهای صفحه‌ی محصول مقایسه کنید. اگر اندازه مناسب نبود، تا ${RETURN_DAYS} پس از دریافت می‌توانید درخواست تعویض کنید.`,
    },
  ],
  earrings: [
    {
      q: 'کدام مدل گوشواره برای استفاده‌ی روزانه مناسب است؟',
      a: 'اگر برای استفاده‌ی روزانه گوشواره‌ای ظریف می‌خواهید، مدل‌های میخی را ببینید. برای مهمانی می‌توانید مدل‌های آویز یا حلقه‌ای را هم امتحان کنید.',
    },
  ],
  sets: [
    {
      q: 'ست جواهرات چه فرقی با خرید جداگانه دارد؟',
      a: 'در هر ست، زیورآلات از نظر طرح و رنگ با هم هماهنگ‌اند. اگر فقط گردنبند یا گوشواره می‌خواهید، مدل‌های تکی را ببینید. ست‌ها در جعبه‌ی هدیه همراه با کیف پارچه‌ای ارسال می‌شوند.',
    },
  ],
}

/** Shown on /category/<id> and published there as FAQPage. */
export function categoryFaq(id: string): { heading: string; items: CategoryFaqItem[] } {
  const plural = PLURAL[id]
  if (!plural) return { heading: '', items: [] }
  const items: CategoryFaqItem[] = [
    ...(SPECIFIC[id] ?? []),
    {
      q: `جنس ${plural} لوکسرا چیست؟`,
      a: `زیورآلات لوکسرا از ${CLAIMS.material} ساخته شده‌اند و ${CLAIMS.skin} هستند. این محصولات طلا یا نقره‌ی عیاردار نیستند. ${CLAIMS.tested}. مشخصات فنی هر مدل در صفحه‌ی همان محصول آمده است.`,
    },
    {
      q: 'چطور از جواهرات فانتزی نگهداری کنم تا رنگشان بماند؟',
      a: 'پس از هر بار استفاده قطعه را با پارچه‌ی نرم میکروفایبر پاک کنید، از تماس آن با عطر، کرم و مواد شیمیایی خودداری کنید و هر قطعه را در کیف پارچه‌ای جداگانه نگه دارید تا روی هم خط نیفتند.',
      link: {
        href: '/blog/how-to-care-for-fashion-jewelry',
        label: 'راهنمای کامل نگهداری از بدلیجات',
      },
    },
    {
      q: 'سفارشم چه زمانی می‌رسد و چطور می‌توانم آن را برگردانم؟',
      a: `${DELIVERY_PROMISE.tehran}. ${DELIVERY_PROMISE.iran}. هزینه‌ی ارسال را هنگام تحویل می‌پردازید. می‌توانید محصول را ${CLAIMS.returnsDetail} برگردانید.`,
      link: { href: '/shipping', label: 'شرایط ارسال و بازگشت' },
    },
  ]
  return { heading: `پرسش‌های رایج درباره‌ی ${plural} لوکسرا`, items }
}
