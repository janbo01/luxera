import { useState, useMemo } from 'react'
import type { ColorOption, SizeOption } from '../types'
import type { ApiProductColor, ApiProductSize, ApiProductVariant } from '../api/product'

function apiColorsToOptions(apiColors: ApiProductColor[]): ColorOption[] {
  const swatches = ['gold', 'rose', 'white'] as const
  return apiColors.map((c, i) => ({
    id: c.id,
    fa: c.name,
    swatch: swatches[i % swatches.length],
    hex: c.hex_code,
  }))
}

function apiSizesToOptions(apiSizes: ApiProductSize[]): SizeOption[] {
  return apiSizes.map((s) => ({ id: s.id, label: s.value, disabled: false }))
}

/**
 * @param requireSize Start with no size and wait for the shopper to pick one (sized pieces in
 *   a category with a size guide: a silently pre-picked ring size is an easy wrong order).
 */
export function useVariantSelector(
  apiColors?: ApiProductColor[],
  apiSizes?: ApiProductSize[],
  apiVariants?: ApiProductVariant[],
  requireSize = false,
) {
  const hasVariants = !!apiVariants?.length

  // Only real options from the API — never placeholder colours/sizes, which would
  // offer shoppers choices the product doesn't have.
  const allColorOptions = useMemo(
    () => (apiColors?.length ? apiColorsToOptions(apiColors) : []),
    [apiColors],
  )

  const allSizeOptions = useMemo(
    () => (apiSizes?.length ? apiSizesToOptions(apiSizes) : []),
    [apiSizes],
  )

  // Start on a colour that can be bought, so a sold-out first colour doesn't make the
  // whole product read as sold.
  const [color, setColor] = useState(
    () =>
      allColorOptions.find((c) => apiVariants?.some((v) => v.color_id === c.id && v.quantity > 0))
        ?.id ??
      allColorOptions[0]?.id ??
      '',
  )
  const [size, setSizeState] = useState(() =>
    requireSize ? '' : (allSizeOptions.find((s) => !s.disabled)?.id ?? allSizeOptions[0]?.id ?? ''),
  )
  // A size the shopper picked themselves is kept even when sold out (so its restock form shows,
  // as for colours); a pre-picked one moves to an available size when the colour changes.
  const [sizePicked, setSizePicked] = useState(false)
  const setSize = (id: string) => {
    setSizeState(id)
    setSizePicked(true)
  }

  const colorOptions = useMemo((): ColorOption[] => {
    if (!hasVariants) return allColorOptions
    const activeVariants = apiVariants!.filter((v) => v.quantity > 0)
    const validColorIds = new Set(activeVariants.map((v) => v.color_id).filter(Boolean))
    return allColorOptions.map((c) => ({ ...c, disabled: !validColorIds.has(c.id) }))
  }, [hasVariants, apiVariants, allColorOptions])

  const sizeOptions = useMemo((): SizeOption[] => {
    if (!hasVariants) return allSizeOptions
    const relevantVariants = apiVariants!.filter(
      (v) => v.quantity > 0 && (v.color_id === color || v.color_id === null),
    )
    const validSizeIds = new Set(relevantVariants.map((v) => v.size_id).filter(Boolean))
    return allSizeOptions.map((s) => ({
      ...s,
      disabled: validSizeIds.size > 0 ? !validSizeIds.has(s.id) : s.disabled,
    }))
  }, [hasVariants, apiVariants, allSizeOptions, color])

  const selectedSizeAvailable = sizeOptions.find((s) => s.id === size && !s.disabled)
  const effectiveSize =
    selectedSizeAvailable || (sizePicked && sizeOptions.some((s) => s.id === size))
      ? size
      : requireSize
        ? ''
        : (sizeOptions.find((s) => !s.disabled)?.id ?? size)
  /** Sizes exist but none is chosen yet: adding has to ask for one first. */
  const sizePending = requireSize && sizeOptions.length > 0 && effectiveSize === ''

  const selectedVariant = useMemo(() => {
    if (!hasVariants || sizePending) return null
    return (
      apiVariants!.find((v) => v.color_id === color && v.size_id === effectiveSize) ??
      apiVariants!.find((v) => v.color_id === color && v.size_id === null) ??
      apiVariants!.find((v) => v.color_id === null && v.size_id === effectiveSize) ??
      apiVariants!.find((v) => v.color_id === null && v.size_id === null) ??
      null
    )
  }, [hasVariants, sizePending, apiVariants, color, effectiveSize])

  const selectedSize = sizeOptions.find((s) => s.id === effectiveSize)
  const selectedColor = colorOptions.find((c) => c.id === color)
  const variantQuantity = hasVariants && !sizePending ? (selectedVariant?.quantity ?? 0) : undefined
  // Some size of the picked colour can still be bought.
  const colorInStock =
    hasVariants &&
    apiVariants!.some((v) => v.quantity > 0 && (v.color_id === color || v.color_id === null))
  // Stock lives on variants (the order service sums their quantities), so a product
  // with no variants has nothing to sell. With no size chosen yet, the colour decides.
  const outOfStock = !hasVariants || (sizePending ? !colorInStock : variantQuantity === 0)
  // Only the picked size is gone; another size of this colour can still be bought.
  const sizeSoldOut = outOfStock && !sizePending && colorInStock && !!effectiveSize
  // Only the picked colour is gone; another one can still be bought.
  const colorSoldOut =
    outOfStock && !sizeSoldOut && hasVariants && apiVariants!.some((v) => v.quantity > 0)

  return {
    color,
    setColor,
    colorOptions,
    selectedColor,
    size,
    setSize,
    sizeOptions,
    selectedSize,
    effectiveSize,
    selectedVariant,
    variantQuantity,
    outOfStock,
    colorSoldOut,
    sizeSoldOut,
    sizePending,
  }
}
