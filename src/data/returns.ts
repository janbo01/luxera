import { RETURN_DAYS } from './claims'
/** The return conditions, read by both the Shipping page and the Terms, so they can't disagree. */
export const RETURN_ELIGIBLE = [
  'قطعه سالم و بدون آسیب فیزیکی باشد.',
  'پلاک اصلی روی قطعه و دست‌نخورده باشد.',
  'قطعه را در بسته‌بندی اصلی برگردانید.',
  `از زمان دریافت قطعه بیش از ${RETURN_DAYS} نگذشته باشد.`,
] as const

export const RETURN_EXCLUDED = [
  'قطعه‌ای که استفاده شده است',
  'قطعه‌ای که پلاک آن جدا شده است',
  'قطعه‌ای که بر اثر بی‌احتیاطی یا تماس با مواد شیمیایی آسیب فیزیکی دیده است',
  'قطعه‌ی سفارشی‌سازی‌شده',
] as const
