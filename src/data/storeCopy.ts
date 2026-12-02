import { CLAIMS } from './claims'
import { DELIVERY_PROMISE, SHIPPING_LABEL } from './shipping'

/** The store's standing promises in one paragraph, for the «درباره‌ی …» blocks under listings.
 *  Built from CLAIMS and DELIVERY_PROMISE so it never drifts from checkout. */
export const STORE_PROMISE_PARAGRAPH = [
  `لوکسرا فروشگاه ${CLAIMS.kind} است. ${CLAIMS.curator}`,
  `همه‌ی قطعه‌ها از ${CLAIMS.material} هستند و ${CLAIMS.skin}؛ ${CLAIMS.tested}.`,
  'بسته‌بندی هدیه با کارت دست‌نویس هنگام ثبت سفارش قابل انتخاب است.',
  `ارسال ${SHIPPING_LABEL} است — ${DELIVERY_PROMISE.short}.`,
  `${CLAIMS.returns}: ${CLAIMS.returnsDetail}.`,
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
