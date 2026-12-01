import { getOrder } from '../api/order'
import { HttpError } from '../api/client'
import { useCartStore } from '../store/cartStore'
import { STORAGE_KEYS } from './constants'

/**
 * The cart stays intact while the shopper is at the bank. Checkout remembers which order and
 * cart lines are being paid for; once the order reads as paid, those lines leave the cart.
 * A cancelled or failed payment leaves everything in place for another try.
 */
interface PendingPayment {
  orderId: string
  lineKeys: string[]
  at: number
}

export type PendingOutcome = 'none' | 'paid' | 'unpaid'

const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000
const PAID = new Set(['paid', 'processing', 'shipped', 'delivered'])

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

export function rememberPendingPayment(orderId: string, lineKeys: string[]): void {
  inflight = null
  try {
    const p: PendingPayment = { orderId, lineKeys, at: Date.now() }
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

let inflight: Promise<PendingOutcome> | null = null

/** Checks the remembered order once per page load; callers share the same answer.
 *  `fresh` re-checks, e.g. after the payment result page sees the payment settle. */
export function reconcilePendingPayment({ fresh = false } = {}): Promise<PendingOutcome> {
  if (fresh) inflight = null
  if (inflight) return inflight
  const pending = read()
  if (!pending) return Promise.resolve('none')
  inflight = getOrder(pending.orderId)
    .then((order): PendingOutcome => {
      if (PAID.has(order.status)) {
        useCartStore.getState().removeLines(pending.lineKeys)
        forgetPendingPayment()
        return 'paid'
      }
      if (order.status === 'cancelled') forgetPendingPayment()
      return 'unpaid'
    })
    .catch((err): PendingOutcome => {
      if (err instanceof HttpError && err.status === 404) forgetPendingPayment()
      inflight = null
      return 'none'
    })
  return inflight
}
