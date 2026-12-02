import { apiFetch, HttpError } from './client'

const BASE = import.meta.env.PUBLIC_PAYMENT_API as string

export interface ApiInitiatePaymentInput {
  order_id: string
  provider: string
}

export interface ApiInitiatePaymentResponse {
  payment_id: string
  provider: string
  redirect_url: string
}

export interface ApiPaymentProvider {
  id: string
}

export type ApiPaymentStatus = 'pending' | 'paid' | 'failed' | 'canceled'

export interface ApiPayment {
  id: string
  order_id: string
  /** Toman, as a decimal string. */
  amount: string
  currency: string
  status: ApiPaymentStatus
  provider: string
  /** Gateway tracking number (Zarinpal ref_id), set once paid. */
  ref_id?: string
  /** Masked card, e.g. 502229******5995. */
  card_pan?: string
  failure_reason?: string
  verified_at?: string
  created_at: string
  updated_at: string
}

export async function getPaymentProviders(): Promise<ApiPaymentProvider[]> {
  const res = await apiFetch<{ providers: ApiPaymentProvider[] }>(`${BASE}/payments/providers`)
  return res?.providers ?? []
}

/** The gateway to use when the shopper isn't choosing one (paying an existing order). */
export async function preferredProvider(): Promise<string | null> {
  const ids = (await getPaymentProviders()).map((p) => p.id)
  return ids.find((id) => id !== 'mock') ?? ids[0] ?? null
}

export async function initiatePayment(
  data: ApiInitiatePaymentInput,
): Promise<ApiInitiatePaymentResponse> {
  return apiFetch<ApiInitiatePaymentResponse>(`${BASE}/payments`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function getPayment(id: string): Promise<ApiPayment> {
  return apiFetch<ApiPayment>(`${BASE}/payments/${id}`)
}

/** The payment service answers this when the order was paid in the meantime. */
export const ALREADY_PAID_MESSAGE = 'order is already paid'

/** Shopper-facing wording for a failed POST /payments. */
export function paymentErrorMessage(err: unknown): string {
  if (!(err instanceof HttpError))
    return 'اتصال برقرار نشد. اینترنت خود را بررسی و دوباره تلاش کنید.'
  switch (err.status) {
    case 409:
      return err.message === ALREADY_PAID_MESSAGE
        ? 'این سفارش قبلاً پرداخت شده است.'
        : 'این سفارش دیگر قابل پرداخت نیست. لطفاً سفارش را دوباره ثبت کنید.'
    case 422:
      return 'مبلغ این سفارش خارج از سقف یا کفِ مجاز درگاه است. برای ثبت سفارش با پشتیبانی تماس بگیرید.'
    case 429:
      return 'درخواست‌های پرداخت زیاد بود. چند دقیقه‌ی دیگر دوباره تلاش کنید.'
    case 502:
    case 503:
    case 504:
      return 'درگاه پرداخت در دسترس نیست. چند لحظه‌ی دیگر دوباره تلاش کنید.'
    case 404:
      return 'سفارش پیدا نشد. لطفاً سفارش را دوباره ثبت کنید.'
    default:
      return 'پرداخت آغاز نشد. لطفاً دوباره تلاش کنید.'
  }
}
