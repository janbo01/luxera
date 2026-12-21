import { CLAIMS, RETURN_DAYS } from './claims'
import { DELIVERY_PROMISE, SHIPPING_LABEL } from './shipping'

/** The store's standing promises in one paragraph, for the «درباره‌ی …» blocks under listings.
 *  Built from CLAIMS and DELIVERY_PROMISE so it never drifts from checkout. */
export const STORE_PROMISE_PARAGRAPH = [
  `لوکسرا فروشگاه ${CLAIMS.kind} است. ${CLAIMS.curator}`,
  `زیورآلات لوکسرا از ${CLAIMS.material} ساخته شده‌اند و ${CLAIMS.skin} هستند. ${CLAIMS.tested}.`,
  'هنگام ثبت سفارش می‌توانید بسته‌بندی هدیه با کارت دست‌نویس را انتخاب کنید.',
  `ارسال ${SHIPPING_LABEL} است. ${DELIVERY_PROMISE.short}.`,
  `می‌توانید محصول را ${CLAIMS.returnsDetail} برگردانید.`,
].join(' ')

/** Visible h1 per category: the search wording, without the «خرید» of the page title. */
export const CATEGORY_HEADINGS: Record<string, string> = {
  necklaces: 'گردنبندهای فانتزی',
  bracelets: 'دستبندهای فانتزی',
  rings: 'انگشترهای فانتزی',
  earrings: 'گوشواره‌های فانتزی',
  sets: 'ست‌های جواهرات فانتزی',
  new: 'تازه‌ترین جواهرات فانتزی',
  bridal: 'جواهرات فانتزی عروس',
  mens: 'جواهرات فانتزی مردانه',
}

/** Shared by the HTML head, CollectionPage schema and hydrated category page. */
export const CATEGORY_SEO_TITLES: Record<string, string> = {
  necklaces: 'خرید گردنبند فانتزی زنانه',
  bracelets: 'خرید دستبند فانتزی زنانه',
  rings: 'خرید انگشتر فانتزی زنانه',
  earrings: 'خرید گوشواره فانتزی دخترانه',
  sets: 'خرید ست جواهرات فانتزی زنانه',
  new: 'جدیدترین محصولات جواهرات فانتزی',
  bridal: 'خرید جواهرات عروس و نامزدی فانتزی',
  mens: 'خرید جواهرات مردانه فانتزی',
}

/** Meta description of /gift (110–160 characters, so Google shows it whole). */
export const GIFT_PAGE_DESCRIPTION = `برای تولد، سالگرد یا حتی بدون مناسبت، از بین زیورآلات لوکسرا هدیه‌ای متناسب با بودجه‌تان پیدا کنید؛ با بسته‌بندی هدیه و بازگشت رایگان تا ${RETURN_DAYS}.`

export const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  necklaces:
    'گردنبندهای فانتزی لوکسرا را از مدل‌های ظریف روزمره تا گردنبندهای نگین‌دار مقایسه کنید. استیل ضدزنگ، ارسال در تهران همان روز یا روز بعد.',
  bracelets: `دستبندهای فانتزی لوکسرا را بر اساس طرح و اندازه‌ی مچ انتخاب کنید. استیل ضدزنگ طلایی یا نقره‌ای، ارسال به سراسر ایران و بازگشت رایگان تا ${RETURN_DAYS}.`,
  rings:
    'برای خرید انگشتر فانتزی زنانه، حلقه‌های ساده و مدل‌های نگین‌دار لوکسرا را ببینید و سایز مناسب را انتخاب کنید. استیل ضدزنگ، ارسال در تهران همان روز یا روز بعد.',
  earrings:
    'گوشواره‌های فانتزی لوکسرا را از مدل‌های میخی ظریف تا حلقه‌ای و آویز ببینید. استیل ضدزنگ، ارسال در تهران همان روز یا روز بعد.',
  sets: 'ست‌های جواهرات فانتزی لوکسرا را برای هدیه یا مهمانی ببینید؛ گردنبند، دستبند و گوشواره با طرح‌های هماهنگ و روکش ماندگار. ارسال به سراسر ایران.',
  new: 'جدیدترین جواهرات فانتزی لوکسرا را ببینید. گردنبند، انگشتر، دستبند و گوشواره‌های تازه‌وارد را بر اساس قیمت و رنگ مقایسه کنید.',
  bridal:
    'جواهرات عروس لوکسرا را برای جشن عروسی یا نامزدی ببینید و ست‌های نگین‌دار با روکش ماندگار را مقایسه کنید.',
  mens: 'برای خرید جواهرات مردانه، دستبند، انگشتر و گردنبندهای لوکسرا را ببینید و مدل مناسب استفاده‌ی روزمره یا مهمانی را انتخاب کنید.',
}

export const COLLECTIONS_DESCRIPTION =
  'کالکشن‌های جواهرات فانتزی لوکسرا را ببینید. در هر کالکشن زیورآلاتی از استیل ضدزنگ با طرح و رنگ هماهنگ برای استفاده‌ی روزمره، مهمانی یا هدیه کنار هم گذاشته‌ایم.'

export const collectionDescription = (name: string, description?: string) =>
  description ||
  `در کالکشن «${name}» لوکسرا زیورآلات فانتزی با طرح‌های هماهنگ را ببینید و قیمت مدل‌ها را مقایسه کنید.`
