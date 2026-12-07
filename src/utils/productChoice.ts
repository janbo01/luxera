import type { CartVariant, Product } from '../types'

/** One-size pieces are stored with a placeholder size ("-"); only a label with a letter or
 *  digit is a size a shopper can choose. */
export const isRealSize = (label: string): boolean => /[\p{L}\p{N}]/u.test(label)

export type ChoiceKind = 'color' | 'size'

/**
 * What must be chosen on the product page before this piece can go in the cart, or null when
 * a quick add (card, wishlist «افزودن همه», shared list) is safe. Every add path outside the
 * product page uses this, so they agree on what needs a choice.
 */
export function needsChoice(p: Product): ChoiceKind | null {
  // Exactly one buyable variant: nothing to choose, the cart line gets its id.
  if (p.soleVariantId && !p.hasSizes) return null
  if (p.hasSizes) return 'size'
  if ((p.colors?.length ?? 0) > 1) return 'color'
  // Several variants but no colour list (e.g. a batch row): the page has to pick one.
  if ((p.variantCount ?? 0) > 1) return 'color'
  return null
}

/** «انتخاب رنگ» / «انتخاب سایز» — the card's link label when a choice is needed. */
export const choiceLabel = (kind: ChoiceKind): string =>
  kind === 'size' ? 'انتخاب سایز' : 'انتخاب رنگ'

/** The variant a quick add should carry: the sole in-stock one, when the API names it. */
export function quickAddVariant(p: Product): CartVariant | undefined {
  if (!p.soleVariantId) return undefined
  return { id: p.soleVariantId, color: p.colors?.length === 1 ? p.colors[0].name : undefined }
}
