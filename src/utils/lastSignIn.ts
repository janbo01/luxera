import { STORAGE_KEYS } from './constants'
import { toFa } from './format'

/** Who last signed in on this device, so checkout can offer a one-tap sign-in. The number
 *  never leaves the browser and is shown masked; «شماره‌ی دیگر» forgets it. */
export interface LastSignIn {
  /** 10 digits, starting with 9. */
  phone: string
  firstName?: string
}

export function readLastSignIn(): LastSignIn | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.lastSignIn)
    if (!raw) return null
    const v = JSON.parse(raw) as Partial<LastSignIn>
    if (typeof v.phone !== 'string' || !/^9\d{9}$/.test(v.phone)) return null
    return { phone: v.phone, firstName: typeof v.firstName === 'string' ? v.firstName : undefined }
  } catch {
    return null
  }
}

export function rememberLastSignIn(v: LastSignIn): void {
  try {
    localStorage.setItem(STORAGE_KEYS.lastSignIn, JSON.stringify(v))
  } catch {
    // private mode or full storage: the card just asks for the number
  }
}

export function forgetLastSignIn(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.lastSignIn)
  } catch {
    // nothing to forget
  }
}

/** «۰۹۱۲ ••• ۶۷۸۹» */
export const maskPhone = (phone: string): string =>
  `${toFa(`0${phone.slice(0, 3)}`)} ••• ${toFa(phone.slice(-4))}`
