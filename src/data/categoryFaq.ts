import { CLAIMS } from './claims'
import { DELIVERY_PROMISE, FREE_SHIPPING_THRESHOLD } from './shipping'
import { formatToman } from '../utils/format'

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
      q: 'چه طول گردنبندی برای من مناسب است؟',
      a: 'برای بیشتر افراد و گردن متوسط ۴۵ سانت مناسب است. ۴۰ تا ۴۲ سانت نزدیک گردن و شبیه چوکر است و ۵۰ تا ۶۰ سانت برای لایه‌بندی چند گردنبند. اندازه را با متر نواری از وسط گردن در جلو بگیرید.',
      link: {
        href: '/blog/necklace-selection-face-shape-neck-length',
        label: 'انتخاب گردنبند بر اساس فرم صورت',
      },
    },
  ],
  rings: [
    {
      q: 'سایز انگشتر را چطور انتخاب کنم؟',
      a: 'دور انگشتی را که انگشتر را در آن می‌پوشید با نخ یا متر نواری اندازه بگیرید، یا قطر داخلی انگشتری را که اندازه‌تان است بسنجید و با سایزهای صفحه‌ی محصول مقایسه کنید؛ اگر سایز مدلی آنجا نیامده، پیش از خرید در واتس‌اپ بپرسید. اگر سایز درست نبود، تا ۴ روز پس از دریافت امکان تعویض هست.',
    },
  ],
  bracelets: [
    {
      q: 'سایز دستبند را چطور انتخاب کنم؟',
      a: 'دور مچ را با متر نواری اندازه بگیرید و با سایزهای صفحه‌ی محصول مقایسه کنید. اگر سایز درست نبود، تا ۴ روز پس از دریافت امکان تعویض هست.',
    },
  ],
  earrings: [
    {
      q: 'کدام مدل گوشواره برای استفاده‌ی روزانه مناسب است؟',
      a: 'گل‌میخ‌های ظریف برای استفاده‌ی هرروزه راحت‌ترند؛ گوشواره‌های آویز و حلقه برای مهمانی و مدل‌های بلند برای مجالس خاص. همه‌ی گوشواره‌های لوکسرا از آلیاژ بدون نیکل‌اند که پوست گوش را تحریک نمی‌کند.',
    },
  ],
  sets: [
    {
      q: 'خرید ست بهتر است یا خرید قطعه‌ها جداگانه؟',
      a: 'قطعه‌های هر ست از نظر طرح، رنگ و متریال با هم هماهنگ انتخاب شده‌اند، پس لازم نیست خودتان آن‌ها را ست کنید. خرید ست معمولاً از خرید تک‌تک همان قطعه‌ها به‌صرفه‌تر است و ست‌ها در جعبه‌ی هدیه‌ی اختصاصی با کیف پارچه‌ای آماده می‌شوند.',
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
      a: `${plural} لوکسرا جواهرات فانتزی‌اند، نه طلا یا نقره‌ی عیاردار: ${CLAIMS.material}، ${CLAIMS.skin}. ${CLAIMS.tested}. مشخصات فنی هر مدل در صفحه‌ی همان محصول آمده است.`,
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
      q: 'سفارش کی می‌رسد و اگر نپسندیدم چه کنم؟',
      a: `${DELIVERY_PROMISE.tehran}. ${DELIVERY_PROMISE.iran}. ارسال برای سفارش‌های بالای ${formatToman(FREE_SHIPPING_THRESHOLD)} رایگان است و ${CLAIMS.returnsDetail} می‌توانید قطعه را برگردانید.`,
      link: { href: '/shipping', label: 'شرایط ارسال و بازگشت' },
    },
  ]
  return { heading: `پرسش‌های رایج درباره‌ی ${plural} لوکسرا`, items }
}
