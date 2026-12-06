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
      { cells: ['۴۵ سانت', 'روزمره', 'گردن متوسط'], recommended: true },
      { cells: ['۵۰ سانت', 'متوسط', 'بیشتر اندازه‌ها'] },
      { cells: ['۵۵ سانت', 'بلند', 'بیشتر اندازه‌ها'] },
      { cells: ['۶۰ سانت', 'استفاده با چند گردنبند', 'بیشتر اندازه‌ها'] },
    ],
    tip: 'گردنبندی را که اندازه‌اش را دوست دارید باز کنید و طولش را با خط‌کش بگیرید. برای تخمین طول یک گردنبند کوتاه، می‌توانید دور گردنتان را با متر نواری اندازه بگیرید و حدود ۵ سانتی‌متر به آن اضافه کنید.',
  },
  rings: {
    title: 'راهنمای سایز انگشتر',
    caption: 'جدول سایز انگشتر',
    columns: ['سایز', 'محیط داخلی', 'قطر داخلی'],
    rows: RING_SIZES.map(ringRow),
    tip: 'نوار باریکی از کاغذ را دور انگشتتان بپیچید و محل رسیدن دو سر نوار به هم را علامت بزنید. نوار را باز کنید و فاصله‌ی سر نوار تا علامت را به میلی‌متر اندازه بگیرید. این عدد را در ستون «محیط داخلی» پیدا کنید. اگر بین دو سایز هستید، سایز بزرگ‌تر را انتخاب کنید.',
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
    tip: 'دور مچتان را درست بالای استخوان مچ با متر نواری اندازه بگیرید. برای اینکه دستبند کمی آزاد باشد، ۱٫۵ تا ۲ سانتی‌متر به این عدد اضافه کنید.',
  },
}
