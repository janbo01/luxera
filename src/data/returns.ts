import { RETURN_DAYS } from './claims'
/** The return conditions, read by both the Shipping page and the Terms, so they can't disagree. */
export const RETURN_ELIGIBLE = [
  'قطعه سالم و بدون آسیب فیزیکی',
  'پلاک اصلی دست‌نخورده',
  'در بسته‌بندی اصلی',
  `تا ${RETURN_DAYS} از تاریخ دریافت`,
] as const

export const RETURN_EXCLUDED = [
  'قطعه‌ای که استفاده شده',
  'قطعه‌ای که پلاکش جدا شده',
  'آسیب فیزیکی ناشی از بی‌احتیاطی یا تماس با مواد شیمیایی',
  'محصول سفارشی‌سازی‌شده',
] as const
