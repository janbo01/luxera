import { toFa } from '../utils/format'

export interface SizeGuide {
  title: string
  caption: string
  columns: [string, string, string]
  rows: { cells: [string, string, string]; recommended?: boolean }[]
  tip: string
}

// Iranian ring sizes: size N has an inner circumference of N + 40 mm.
const RING_SIZES = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]

const ringRow = (size: number) => {
  const circumference = size + 40
  const diameter = (circumference / Math.PI).toFixed(1)
  return {
    cells: [
      toFa(size),
      `${toFa(circumference)} میلی‌متر`,
      `${toFa(diameter).replace('.', '٫')} میلی‌متر`,
    ] as [string, string, string],
    recommended: size === 14,
  }
}

/** Size tables by category slug. A category without one gets no «راهنمای سایز» button. */
export const SIZE_GUIDES: Partial<Record<string, SizeGuide>> = {
  necklaces: {
    title: 'راهنمای طول گردنبند',
    caption: 'جدول طول گردنبند',
    columns: ['طول', 'سبک', 'مناسب برای'],
    rows: [
      { cells: ['۴۰ سانت', 'چوکر', 'گردن باریک'] },
      { cells: ['۴۲ سانت', 'کوتاه', 'گردن باریک تا متوسط'] },
      { cells: ['۴۵ سانت', 'روزانه', 'گردن متوسط'], recommended: true },
      { cells: ['۵۰ سانت', 'متوسط', 'همه گردن‌ها'] },
      { cells: ['۵۵ سانت', 'بلند', 'همه گردن‌ها'] },
      { cells: ['۶۰ سانت', 'لایه‌بندی', 'همه گردن‌ها'] },
    ],
    tip: 'نکته: یک گردنبند هم‌اندازه را روی خط‌کش بگذارید، یا با متر نواری دور گردن را اندازه بگیرید و ۵ سانت به آن اضافه کنید.',
  },
  rings: {
    title: 'راهنمای سایز انگشتر',
    caption: 'جدول سایز انگشتر',
    columns: ['سایز', 'محیط داخلی', 'قطر داخلی'],
    rows: RING_SIZES.map(ringRow),
    tip: 'نکته: نوار باریکی از کاغذ را دور پایه‌ی انگشت بپیچید، محل رسیدن دو سر را علامت بزنید و طولش را با خط‌کش بخوانید؛ این عدد محیط داخلی است. انگشت‌ها آخر روز و در هوای گرم کمی بزرگ‌ترند؛ اگر بین دو سایز بودید، بزرگ‌تر را بردارید.',
  },
  bracelets: {
    title: 'راهنمای سایز دستبند',
    caption: 'جدول سایز دستبند بر اساس دور مچ',
    columns: ['دور مچ', 'طول دستبند', 'حالت روی دست'],
    rows: [
      { cells: ['۱۴ تا ۱۵ سانت', '۱۶ سانت', 'کمی آزاد'] },
      { cells: ['۱۵ تا ۱۶ سانت', '۱۷ سانت', 'کمی آزاد'], recommended: true },
      { cells: ['۱۶ تا ۱۷ سانت', '۱۸ سانت', 'کمی آزاد'] },
      { cells: ['۱۷ تا ۱۸ سانت', '۱۹ سانت', 'کمی آزاد'] },
    ],
    tip: 'نکته: دور مچ را درست بالای استخوان مچ با متر نواری یا یک نوار کاغذ اندازه بگیرید و برای اینکه دستبند راحت بنشیند ۱٫۵ تا ۲ سانت به آن اضافه کنید.',
  },
}
