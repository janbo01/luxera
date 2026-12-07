import { getOrder, type ApiOrder } from '../api/order'
import { HttpError } from '../api/client'
import { useCartStore } from '../store/cartStore'
import { STORAGE_KEYS } from './constants'

/**
 * The cart stays intact while the shopper is at the bank. Checkout remembers which order and
 * cart lines are being paid for; once the order reads as paid, those lines leave the cart.
 * A cancelled or failed payment leaves everything in place for another try, and checkout
 * offers to pay that same order instead of placing a second one.
 */
interface PendingPayment {
  orderId: string
  lineKeys: string[]
  /** Checkout's fingerprint of what was ordered; the same inputs reuse the order. */
  key?: string
  at: number
}

export type PendingOutcome = 'none' | 'paid' | 'unpaid'

interface PendingCheck {
  outcome: PendingOutcome
  order?: ApiOrder
  key?: string
}

const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000
const PAID = new Set(['paid', 'processing', 'shipped', 'delivered'])
const CANCELLED = new Set(['cancelled', 'canceled'])

function read(): PendingPayment | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.pendingPayment)
    if (!raw) return null
    const p = JSON.parse(raw) as PendingPayment
    if (!p.orderId || Date.now() - p.at > MAX_AGE_MS) {
      forgetPendingPayment()
      return null
    }
    return p
  } catch {
    return null
  }
}

export function rememberPendingPayment(orderId: string, lineKeys: string[], key?: string): void {
  inflight = null
  try {
    const p: PendingPayment = { orderId, lineKeys, key, at: Date.now() }
    localStorage.setItem(STORAGE_KEYS.pendingPayment, JSON.stringify(p))
  } catch {
    /* storage unavailable: the cart simply isn't cleared automatically */
  }
}

export function forgetPendingPayment(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.pendingPayment)
  } catch {
    /* ignore */
  }
}

let inflight: Promise<PendingCheck> | null = null

function check(fresh: boolean): Promise<PendingCheck> {
  if (fresh) inflight = null
  if (inflight) return inflight
  const pending = read()
  if (!pending) return Promise.resolve({ outcome: 'none' })
  inflight = getOrder(pending.orderId)
    .then((order): PendingCheck => {
      if (PAID.has(order.status)) {
        useCartStore.getState().removeLines(pending.lineKeys)
        forgetPendingPayment()
        return { outcome: 'paid' }
      }
      if (CANCELLED.has(order.status)) {
        forgetPendingPayment()
        return { outcome: 'unpaid' }
      }
      return { outcome: 'unpaid', order, key: pending.key }
    })
    .catch((err): PendingCheck => {
      if (err instanceof HttpError && err.status === 404) forgetPendingPayment()
      inflight = null
      return { outcome: 'none' }
    })
  return inflight
}

/** Checks the remembered order once per page load; callers share the same answer.
 *  `fresh` re-checks, e.g. after the payment result page sees the payment settle. */
export async function reconcilePendingPayment({ fresh = false } = {}): Promise<PendingOutcome> {
  const c = await check(fresh)
  return c.outcome
}

/** The remembered order when it is still waiting for payment, with checkout's fingerprint. */
export async function unpaidPendingOrder(): Promise<{ order: ApiOrder; key?: string } | null> {
  const c = await check(false)
  return c.order ? { order: c.order, key: c.key } : null
}
