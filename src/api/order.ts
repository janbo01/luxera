import { apiFetch, HttpError } from './client'
import type { Order, OrderStatus } from '../types'

const BASE = import.meta.env.PUBLIC_ORDER_API as string

export interface ApiCartProduct {
  title: string
  price: string
  image_url: string
}

export interface ApiCartItem {
  product_id: string
  quantity: number
  product: ApiCartProduct
}

export interface ApiCart {
  items: ApiCartItem[]
  subtotal: string
}

export interface ApiOrderItem {
  id: string
  product_id: string
  title: string
  price_at_purchase: string
  quantity: number
  subtotal: string
  variant_id?: string | null
  variant_label?: string
  /** Product photo at checkout; empty (or absent) for older orders. */
  image_url?: string
}

/** The order service writes «canceled»; older rows and the storefront type say «cancelled». */
export type ApiOrderStatus =
  'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'canceled'

export interface ApiOrder {
  id: string
  /** Short sequential number shown to customers (#1048). */
  order_number?: number
  status: ApiOrderStatus
  tracking_code?: string
  subtotal: string
  discount_amount?: string
  total_amount: string
  coupon_id?: string
  shipping_address_id: string
  shipping_method: string
  delivery_date?: string
  delivery_slot?: string
  notes?: string
  loyalty_points_used?: number
  loyalty_discount_amount?: string
  loyalty_points_earned?: number
  items: ApiOrderItem[]
  created_at: string
}

export interface ApiOrdersResponse {
  orders: ApiOrder[]
  total: number
}

export interface ApiCheckoutItem {
  product_id: string
  quantity: number
  variant_id?: string
  /** How the choice reads («رنگ: یاسی · سایز: ۱۸»), stored on the order item for the warehouse. */
  variant_label?: string
}

export interface ApiCheckoutInput {
  coupon_code?: string
  shipping_address_id: string
  shipping_method: string
  delivery_date?: string
  delivery_slot?: string
  notes?: string
  gift_wrap?: boolean
  /** Text for the handwritten card; only kept when gift_wrap is true. */
  gift_message?: string
  items?: ApiCheckoutItem[]
  loyalty_points_to_use?: number
}

export interface ApiCoupon {
  id: string
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: string
  min_order_amount: string
  max_discount?: string | null
  expires_at: string | null
}

export interface ApiApplyCouponResponse {
  coupon_id: string
  code: string
  discount_type: string
  discount_value: string
  discount_amount: string
  final_total: string
}

export interface ApiDeliverySlotItem {
  label: string
}

export interface ApiDeliverySlot {
  date: string
  slots: ApiDeliverySlotItem[]
}

export async function getCart(): Promise<ApiCart> {
  return apiFetch<ApiCart>(`${BASE}/cart`)
}

export async function setCartItem(productId: string, quantity: number): Promise<void> {
  await apiFetch(`${BASE}/cart/items`, {
    method: 'POST',
    body: JSON.stringify({ product_id: productId, quantity }),
  })
}

export async function removeCartItem(productId: string): Promise<void> {
  await apiFetch(`${BASE}/cart/items/${productId}`, { method: 'DELETE' })
}

export async function clearCart(): Promise<void> {
  await apiFetch(`${BASE}/cart`, { method: 'DELETE' })
}

export async function listOrders(): Promise<ApiOrdersResponse> {
  return apiFetch<ApiOrdersResponse>(`${BASE}/orders`)
}

export async function getOrder(id: string): Promise<ApiOrder> {
  return apiFetch<ApiOrder>(`${BASE}/orders/${id}`)
}

/** Checkout errors arrive as English server messages; this is what the shopper reads. */
const CHECKOUT_ERRORS_FA: [RegExp, string][] = [
  [/cart is empty/, 'سبد خرید خالی است.'],
  [/insufficient stock/, 'موجودی یکی از قطعه‌ها کافی نیست. سبد را بررسی کنید.'],
  [/unavailable/, 'یکی از قطعه‌ها دیگر فروشی نیست. آن را از سبد حذف کنید.'],
  [
    /variant required/,
    'برای یکی از قطعه‌ها رنگ یا سایز انتخاب نشده است. آن را از سبد حذف کنید و از صفحه‌ی محصول دوباره اضافه کنید.',
  ],
  [/shipping address/, 'آدرس ارسال پیدا نشد. آدرس را دوباره وارد کنید.'],
  [/shipping method/, 'روش ارسال معتبر نیست. روش دیگری انتخاب کنید.'],
  [/delivery date or slot/, 'این زمان تحویل دیگر در دسترس نیست. زمان دیگری انتخاب کنید.'],
  [/coupon not found/, 'کد تخفیف معتبر نیست.'],
  [/coupon is inactive|coupon has expired/, 'کد تخفیف منقضی شده است.'],
  [/coupon usage limit/, 'ظرفیت استفاده از این کد تخفیف تمام شده است.'],
  [/below coupon minimum/, 'مبلغ سفارش به حداقلِ لازم برای این کد تخفیف نمی‌رسد.'],
  [/loyalty points/, 'امتیاز باشگاه شما برای این مقدار کافی نیست.'],
]

export function checkoutErrorMessage(err: unknown): string {
  if (!(err instanceof HttpError))
    return 'اتصال برقرار نشد. اینترنت خود را بررسی و دوباره تلاش کنید.'
  const hit = CHECKOUT_ERRORS_FA.find(([re]) => re.test(err.message))
  return hit ? hit[1] : 'ثبت سفارش انجام نشد. دوباره تلاش کنید.'
}

export async function checkout(data: ApiCheckoutInput): Promise<ApiOrder> {
  return apiFetch<ApiOrder>(`${BASE}/orders/checkout`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function cancelOrder(id: string): Promise<void> {
  await apiFetch(`${BASE}/orders/${id}/cancel`, { method: 'PATCH' })
}

export async function getCoupon(code: string): Promise<ApiCoupon> {
  return apiFetch<ApiCoupon>(`${BASE}/coupons/${code}`)
}

export async function applyCoupon(code: string, subtotal: string): Promise<ApiApplyCouponResponse> {
  return apiFetch<ApiApplyCouponResponse>(`${BASE}/coupons/apply`, {
    method: 'POST',
    body: JSON.stringify({ code, subtotal }),
  })
}

export async function getDeliverySlots(): Promise<ApiDeliverySlot[]> {
  const res = await apiFetch<{ options: ApiDeliverySlot[] }>(`${BASE}/delivery/slots`)
  return res?.options ?? []
}

const ORDER_STATUS_MAP: Record<string, OrderStatus> = {
  pending: 'pending',
  paid: 'processing',
  processing: 'processing',
  shipped: 'shipped',
  delivered: 'delivered',
  cancelled: 'cancelled',
  canceled: 'cancelled',
}

export function adaptOrder(o: ApiOrder): Order {
  return {
    id: o.id,
    number: o.order_number,
    date: new Date(o.created_at).toLocaleDateString('fa-IR'),
    createdAt: o.created_at,
    status: ORDER_STATUS_MAP[o.status] ?? 'pending',
    items: o.items.map((it) => ({
      productId: it.product_id,
      name: it.title,
      qty: it.quantity,
      price: parseFloat(it.price_at_purchase),
      // Older order items have no image; the history shows the line-art fallback for those.
      illus: '',
      image: it.image_url ?? '',
      variantLabel: it.variant_label || undefined,
      variantId: it.variant_id || undefined,
    })),
    total: parseFloat(o.total_amount),
    address: o.shipping_address_id,
    trackingCode: o.tracking_code ?? null,
  }
}
