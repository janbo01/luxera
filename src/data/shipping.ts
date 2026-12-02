import type { ShippingMethod } from '../types'

export type ShippingId = ShippingMethod

export interface ShippingOption {
  id: ShippingId
  name: string
  nameEn: string
  etaLabel: string
  /** etaLabel in days, for structured data. */
  transitDays: { min: number; max: number }
  teheranOnly: boolean
  desc: string
}

export const SHIPPING: ShippingOption[] = [
  {
    id: 'snapp_box',
    name: 'اسنپ‌باکس',
    nameEn: 'Snapp Box',
    etaLabel: 'زمان دلخواه شما',
    transitDays: { min: 0, max: 1 },
    teheranOnly: true,
    desc: 'تحویل درب منزل در بازه زمانی دلخواه — فقط تهران',
  },
  {
    id: 'tipax',
    name: 'تیپاکس',
    nameEn: 'Tipax',
    etaLabel: '۲ تا ۳ روز کاری',
    transitDays: { min: 2, max: 3 },
    teheranOnly: false,
    desc: 'ارسال به سراسر کشور — ۲ تا ۳ روز کاری',
  },
  {
    id: 'post',
    name: 'پست پیشتاز',
    nameEn: 'Express Post',
    etaLabel: '۳ تا ۵ روز کاری',
    transitDays: { min: 3, max: 5 },
    teheranOnly: false,
    desc: 'ارسال به سراسر کشور — ۳ تا ۵ روز کاری',
  },
]

/** Shipping is پس‌کرایه for every method: the courier is paid on delivery, so no
 *  shipping charge is added to the order (backend/order/internal/service/delivery.go). */
export const SHIPPING_LABEL = 'پس‌کرایه'
export const SHIPPING_NOTE = 'هزینه‌ی ارسال را هنگام تحویل به مأمور ارسال می‌پردازید.'

/**
 * The one set of delivery promises every page repeats (product trust row, product
 * Shipping tab, Shipping page, FAQ, home). It describes what checkout sells.
 */
export const DELIVERY_PROMISE = {
  tehran: 'تهران: اسنپ‌باکس، همان روز یا روز بعد در بازه‌ی دلخواه',
  iran: 'سایر شهرها: تیپاکس ۲ تا ۳ روز کاری، پست پیشتاز ۳ تا ۵ روز کاری',
  short: 'تهران: همان روز یا روز بعد · سایر شهرها: ۲ تا ۵ روز کاری',
} as const
