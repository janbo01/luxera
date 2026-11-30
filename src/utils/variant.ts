import { toFa } from './format'
import type { CartVariant } from '../types'

/** «رنگ: صورتی صدفی · سایز: ۱۸», or '' when nothing was chosen. */
export function variantLabel(variant?: CartVariant): string {
  if (!variant) return ''
  return [
    variant.color ? `رنگ: ${variant.color}` : '',
    variant.size ? `سایز: ${toFa(variant.size)}` : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
