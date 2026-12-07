import type { AddressForm } from '../types'
import type { ShippingId } from '../data/shipping'

/**
 * A guest's half-filled checkout (address, notes, shipping method), so a reload or a trip to
 * another tab doesn't wipe it. sessionStorage: this tab only, gone when it closes; cleared once
 * the order goes to payment.
 */
export interface CheckoutDraft {
  addr: AddressForm
  orderNotes: string
  shipping: ShippingId | null
}

const KEY = 'luxera-checkout-draft'

const FIELDS: (keyof AddressForm)[] = [
  'label',
  'name',
  'phone',
  'province',
  'city',
  'street',
  'postal',
]

export function readCheckoutDraft(): CheckoutDraft | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const d = JSON.parse(raw) as Partial<CheckoutDraft>
    const addr = d.addr as Partial<AddressForm> | undefined
    if (!addr || !FIELDS.every((f) => typeof addr[f] === 'string')) return null
    return {
      addr: addr as AddressForm,
      orderNotes: typeof d.orderNotes === 'string' ? d.orderNotes : '',
      shipping: typeof d.shipping === 'string' ? d.shipping : null,
    }
  } catch {
    return null
  }
}

export function saveCheckoutDraft(draft: CheckoutDraft): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    /* storage full or blocked: the draft is a convenience */
  }
}

export function clearCheckoutDraft(): void {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}
