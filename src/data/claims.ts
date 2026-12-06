/**
 * What Luxera says about itself. Pages render these lines instead of writing their own, so a
 * promise is added or withdrawn in one place. Not claimed, because nothing backs them:
 * handmade, brand or stock counts, certificates of authenticity, insurance of our own
 * (only the carriers insure parcels).
 */
/** The return window, in one place. Pages and data read this instead of typing it. */
export const RETURN_DAYS = '۴ روز'

export const CLAIMS = {
  /** What the store sells, in a phrase. */
  kind: 'جواهرات فانتزی منتخب',
  material: 'آلیاژ بدون نیکل با روکش ماندگار',
  skin: 'مناسب پوست حساس',
  tested: 'نمونه‌ی هر طرح پیش از ورود به فروشگاه با آب، عرق و عطر آزمایش می‌شود',
  testedShort: 'آزمایش‌شده با آب، عرق و عطر',
  returns: `${RETURN_DAYS} بازگشت رایگان`,
  returnsDetail: `تا ${RETURN_DAYS} پس از دریافت، بدون هزینه، در بسته‌بندی اصلی`,
  tracking: 'ارسال با کد رهگیری',
  carrierInsurance: 'مرسوله‌های تیپاکس و پست با بیمه‌ی شرکتِ حمل ارسال می‌شوند',
  securePay: 'پرداخت از درگاه امن بانکی',
  /** The store curates; it doesn't make or design pieces. */
  curator: 'خودمان نمی‌سازیم و طراحی نمی‌کنیم؛ انتخاب می‌کنیم و پیش از فروش آزمایش می‌کنیم.',
} as const

export const SITE_TITLE_TAG = 'خرید زیورآلات فانتزی'

export const SITE_DESCRIPTION = `در لوکسرا گردنبند، گوشواره، دستبند و انگشتر فانتزی را ببینید و قیمت مدل‌ها را مقایسه کنید. زیورآلات از ${CLAIMS.material} ساخته شده‌اند.`

/** «آیا محصولات لوکسرا اصل هستند؟» — on the FAQ page and in its structured data. */
export const FAQ_AUTHENTIC_ANSWER = `لوکسرا جواهرات فانتزی می‌فروشد، نه طلا یا نقره‌ی عیاردار، و همین را صادقانه می‌گوییم. ${CLAIMS.curator} ${CLAIMS.tested}؛ طرحی که از این آزمون سربلند بیرون نیاید، به فروشگاه نمی‌آید.`

// Kept under 160 characters so search results show it whole.
export const ABOUT_DESCRIPTION = `داستان لوکسرا — فروشگاه ${CLAIMS.kind}. خودمان نمی‌سازیم؛ هر طرح را پیش از فروش با آب، عرق و عطر آزمایش می‌کنیم. آلیاژ بدون نیکل و ${CLAIMS.returns}.`
