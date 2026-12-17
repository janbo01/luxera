import { useEffect, useRef, useState, type FC } from 'react'
import { DELIVERY_PROMISE } from '../../data/shipping'
import { CLAIMS } from '../../data/claims'
import Icon from '../icons/Icon'
import QuantityStepper from '../shared/QuantityStepper'
import Stars from './Stars'
import { formatDecimal, formatToman, formatNumber, toFa, UNIT_SPACE } from '../../utils/format'
import { useWishlist } from '../../hooks/useWishlist'
import { useVariantSelector } from '../../hooks/useVariantSelector'
import { hexToSwatch } from '../../utils/colorSwatch'
import { hasPrice } from '../../utils/stock'
import { scrollBehavior } from '../../utils/motion'
import { isRealSize } from '../../utils/productChoice'
import { StockNotifyForm } from './StockNotifyForm'
import { ShareRow } from './ShareRow'
import { cartLineKey, useCartStore } from '../../store/cartStore'
import { useHydrated } from '../../hooks/useHydrated'
import type { CartVariant, Product, ProductDetail } from '../../types'
import type { ApiProductColor, ApiProductSize, ApiProductVariant } from '../../api/product'
import { RETURN_DAYS } from '../../data/claims'

interface InfoPanelProps {
  product: ProductDetail
  apiColors?: ApiProductColor[]
  apiSizes?: ApiProductSize[]
  apiVariants?: ApiProductVariant[]
  onAdd: (product: Product, variant?: CartVariant) => void
  /** Absent when the category has no size table. */
  onSizeGuide?: () => void
  /** The product's category page, for the label above the title. */
  categoryHref?: string
}

const PERKS = [
  {
    icon: 'shield',
    heading: CLAIMS.testedShort,
    body: `${CLAIMS.material}، ${CLAIMS.skin}`,
  },
  {
    icon: 'truck',
    heading: 'ارسال پس‌کرایه به سراسر ایران',
    body: DELIVERY_PROMISE.short,
  },
  {
    icon: 'refresh',
    heading: CLAIMS.returns,
    body: `تا ${RETURN_DAYS} پس از دریافت، با بسته‌بندی اصلی`,
  },
]

const SWATCH_BG: Record<string, string> = {
  gold: 'bg-[linear-gradient(135deg,var(--color-gold),var(--color-copper))]',
  rose: 'bg-[linear-gradient(135deg,var(--color-dust-rose-light),var(--color-dust-rose))]',
  white: 'bg-[linear-gradient(135deg,var(--color-surface-2),var(--color-plate))]',
}

const InfoPanel: FC<InfoPanelProps> = ({
  product: p,
  apiColors,
  apiSizes,
  apiVariants,
  onAdd,
  onSizeGuide,
  categoryHref,
}) => {
  const {
    color,
    setColor,
    colorOptions,
    selectedColor,
    setSize,
    sizeOptions,
    selectedSize,
    effectiveSize,
    selectedVariant,
    variantQuantity,
    outOfStock: stockOut,
    colorSoldOut,
    sizeSoldOut,
    sizePending,
  } = useVariantSelector(
    apiColors,
    apiSizes,
    apiVariants,
    // Any piece with real sizes (rings, bracelets, necklace lengths): no size is pre-picked,
    // so «افزودن» can't silently order the first one, with or without a size guide.
    !!apiSizes?.some((s) => isRealSize(s.value)),
  )
  // Shown after «افزودن» with no size chosen.
  const [sizePrompt, setSizePrompt] = useState(false)
  const sizeGroupRef = useRef<HTMLDivElement>(null)
  const priced = hasPrice(p)
  const outOfStock = stockOut || !priced

  const effectiveStock = variantQuantity ?? p.stockCount
  const lineKey = cartLineKey(p.id, selectedVariant ? { id: selectedVariant.id } : undefined)
  const inCartQty = useCartStore((s) => s.items.find((x) => x.key === lineKey)?.qty ?? 0)
  // Most pieces exist once: when the cart already holds them all, the next step is paying.
  const hydrated = useHydrated()
  const allInCart = hydrated && inCartQty > 0 && inCartQty >= effectiveStock
  const [rawQty, setQty] = useState(1)
  // Clamp to the selected variant's stock (it changes with colour/size), never below 1.
  const qty = Math.max(1, Math.min(rawQty, effectiveStock))
  // Sticky mobile buy bar: shown whenever the main add-to-cart row is out of view — below the
  // gallery on arrival as well as scrolled past. The bottom margin is the bar's own height, so
  // the bar leaves only once the row has cleared it.
  const ctaRef = useRef<HTMLDivElement>(null)
  const [ctaOffscreen, setCtaOffscreen] = useState(false)
  useEffect(() => {
    const el = ctaRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    // The buy bar (72px) covers the bottom of the screen, and on phones it stands on the 56px
    // bottom nav: the CTA counts as off screen once it slips under both.
    const covered = window.matchMedia('(max-width: 720px)').matches ? 128 : 72
    const io = new IntersectionObserver(([entry]) => setCtaOffscreen(!entry.isIntersecting), {
      rootMargin: `0px 0px -${covered}px 0px`,
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  // While the buy bar is up, phones hide the bottom nav under it (see [data-buybar] in
  // index.css): two fixed bars stacked took ~130px of a small screen.
  useEffect(() => {
    const root = document.documentElement
    if (ctaOffscreen) root.dataset.buybar = ''
    else delete root.dataset.buybar
    return () => {
      delete root.dataset.buybar
    }
  }, [ctaOffscreen])
  const { wishlisted, toggle } = useWishlist(p)
  // Save for later sits beside the CTA as an icon, the way shoppers expect it.
  const heartButton = (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={wishlisted}
      aria-label={wishlisted ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
      className={`shrink-0 w-[56px] min-h-[56px] rounded-full border grid place-items-center transition-colors duration-[var(--dur-fast)] ${wishlisted ? 'border-plum text-plum bg-plum/[.06]' : 'border-rule text-ink bg-surface hover:border-ink'}`}
    >
      <Icon name={wishlisted ? 'heart-filled' : 'heart'} size={20} />
    </button>
  )
  // One-size products are stored with a placeholder size ("-"); a picker showing a
  // lone dash is noise, so only render it when a size has a real label.
  const hasRealSizes = sizeOptions.some((s) => isRealSize(s.label))

  const hasDiscount = p.oldPrice != null && Number.isFinite(p.price) && p.oldPrice > p.price
  const discountPct = hasDiscount ? Math.round((1 - p.price / p.oldPrice!) * 100) : 0

  const handleAdd = () => {
    if (sizePending) {
      setSizePrompt(true)
      const group = sizeGroupRef.current
      group?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' })
      group?.querySelector('button')?.focus({ preventScroll: true })
      return
    }
    const safeQty = Math.min(qty, effectiveStock)
    const variant: CartVariant | undefined = selectedVariant
      ? {
          id: selectedVariant.id,
          color: selectedVariant.color_id ? selectedColor?.fa : undefined,
          size: selectedVariant.size_id && hasRealSizes ? selectedSize?.label : undefined,
        }
      : undefined
    for (let i = 0; i < safeQty; i++) onAdd({ ...p, stockCount: effectiveStock }, variant)
  }

  return (
    <div className="flex flex-col px-1.5 pt-2">
      {/* Category. The SKU and Latin name live in the specs tab: nothing to decide here. */}
      <div className="flex items-center gap-3.5 mb-[18px]">
        {categoryHref ? (
          <a
            href={categoryHref}
            className="text-[13px] text-copper-dark inline-flex items-center gap-2 min-h-11 -my-3 before:block before:w-[18px] before:h-px before:bg-current before:opacity-60 hover:text-plum transition-colors duration-[var(--dur-fast)]"
          >
            {p.cat || 'جواهرات'}
          </a>
        ) : (
          <span className="text-[13px] text-copper-dark inline-flex items-center gap-2 before:block before:w-[18px] before:h-px before:bg-current before:opacity-60">
            {p.cat || 'جواهرات'}
          </span>
        )}
      </div>

      {/* Product name */}
      <h1 className="t-h1 m-0 text-ink">{p.fa}</h1>

      {/* Price block: straight under the name, so a phone shows it in the first screen */}
      <div className="mt-3 flex flex-col gap-1">
        {hasDiscount && (
          <div className="inline-flex items-center gap-2.5">
            <span className="text-[16px] line-through text-muted [font-feature-settings:'tnum']">
              {formatToman(p.oldPrice!)}
            </span>
            {discountPct > 0 && (
              <span className="px-2.5 py-1 bg-sale text-bg rounded-full text-[12.5px] font-medium leading-none">
                {toFa(discountPct)}٪ تخفیف
              </span>
            )}
          </div>
        )}
        <div
          className={`${hasDiscount ? 'mt-1.5' : ''} flex items-center justify-between gap-3 flex-wrap`}
        >
          <span className="font-heading text-[clamp(30px,3vw,38px)] font-bold text-ink leading-none flex items-baseline gap-2 [font-feature-settings:'tnum']">
            {priced ? formatNumber(p.price) : '—'}
            {priced && (
              <small className="font-body text-[13px] font-normal text-muted">
                {UNIT_SPACE}تومان
              </small>
            )}
          </span>
          {priced && stockOut && (
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-bg-2 text-ink-2 text-[12.5px] font-medium leading-none">
              <span className="w-1.5 h-1.5 rounded-full bg-muted" aria-hidden="true" />
              {sizeSoldOut
                ? 'این سایز موجود نیست'
                : colorSoldOut
                  ? 'این رنگ موجود نیست'
                  : 'ناموجود'}
            </span>
          )}
        </div>
      </div>

      {/* Short description */}
      {/* A two-line summary; the full text is in the description tab, so it isn't shown twice. */}
      {p.shortDescription && (
        <div className="mt-3.5 max-w-[52ch]">
          <p className="m-0 text-[14.5px] leading-[1.9] text-ink-2 font-body line-clamp-2">
            {p.shortDescription}
          </p>
          <a
            href="#details"
            onClick={(e) => {
              // Tabs selects the description tab and scrolls; a bare jump could land on another tab.
              e.preventDefault()
              window.dispatchEvent(new CustomEvent('product:show-description'))
            }}
            className="inline-flex items-center min-h-[44px] text-[13px] text-muted underline underline-offset-4 hover:text-ink transition-colors duration-[var(--dur-fast)]"
          >
            توضیحات کامل
          </a>
        </div>
      )}

      {/* Rating */}
      <div className="flex items-center gap-3 mt-2.5 pb-2.5 border-b border-rule text-[12.5px] text-muted">
        {p.reviewCount > 0 ? (
          <>
            <Stars value={p.rating} size={14} />
            <span className="text-[13px] text-ink font-medium [font-feature-settings:'tnum']">
              {formatDecimal(p.rating)}
            </span>
            <span className="w-[3px] h-[3px] rounded-full bg-muted/50 flex-shrink-0" />
            <a
              href="#reviews"
              className="inline-flex items-center gap-1 min-h-[44px] text-muted underline-offset-4 hover:text-ink hover:underline transition-colors duration-[var(--dur-fast)]"
            >
              <b className="text-ink font-semibold">{toFa(p.reviewCount)}</b> نظر
            </a>
          </>
        ) : (
          // No reviews yet: no stars at all. An empty row next to the price reads as a bad
          // rating; the reviews section further down asks for the first one.
          <a
            href="#reviews"
            className="inline-flex items-center gap-1.5 min-h-[44px] text-muted underline-offset-4 hover:text-ink hover:underline transition-colors duration-[var(--dur-fast)]"
          >
            <Icon name="edit" size={13} />
            هنوز نظری ثبت نشده
          </a>
        )}
      </div>

      {/* One colour is not a choice: state it as a line of text instead of a picker. */}
      {colorOptions.length === 1 && (
        <p className="mt-[22px] m-0 text-[13px] text-ink flex items-center gap-2">
          <b className="font-heading font-semibold">رنگ:</b>
          {colorOptions[0].hex && (
            <span
              className="w-3.5 h-3.5 rounded-full ring-1 ring-inset ring-ink/20"
              style={{ background: hexToSwatch(colorOptions[0].hex) }}
              aria-hidden="true"
            />
          )}
          <span className="text-copper-dark font-body text-[14px]">{colorOptions[0].fa}</span>
        </p>
      )}

      {/* Color selector */}
      {colorOptions.length > 1 && (
        <div className="mt-[26px]">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[13px] text-ink font-medium flex items-center gap-2">
              <b className="font-heading font-semibold">رنگ:</b>
              <span className="text-copper-dark font-body text-[14px]">{selectedColor?.fa}</span>
            </span>
          </div>
          <div className="flex gap-2.5 items-center flex-wrap" role="group" aria-label="انتخاب رنگ">
            {/* A sold-out colour stays selectable so its restock form can be reached. */}
            {colorOptions.map((c) => (
              <button
                key={c.id}
                className={`w-[48px] h-[48px] rounded-full cursor-pointer border-2 relative grid place-items-center transition-transform duration-[var(--dur-fast)] hover:scale-[1.06] p-0 bg-transparent flex-shrink-0 ${c.id === color ? 'border-ink' : 'border-transparent'} ${c.disabled ? 'opacity-40 after:absolute after:inset-x-1 after:top-1/2 after:h-px after:bg-ink after:-rotate-45' : ''}`}
                style={
                  c.hex ? ({ '--swatch': hexToSwatch(c.hex) } as React.CSSProperties) : undefined
                }
                onClick={() => setColor(c.id)}
                aria-pressed={c.id === color}
                aria-label={c.disabled ? `${c.fa}، ناموجود` : c.fa}
              >
                <span
                  className={`absolute inset-[3px] rounded-full ${!c.hex ? (SWATCH_BG[c.swatch] ?? '') : ''}`}
                  style={c.hex ? { background: `var(--swatch, ${c.hex})` } : undefined}
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Size selector — only when the product actually has sizes */}
      {hasRealSizes && (
        <div className="mt-[22px]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[13px] text-ink font-medium flex items-center gap-2">
              <b className="font-heading font-semibold">سایز:</b>
              {selectedSize ? (
                <span className="text-copper-dark font-body text-[14px]">{selectedSize.label}</span>
              ) : (
                <span className="text-muted font-body text-[13px] font-normal">انتخاب نشده</span>
              )}
            </span>
            {onSizeGuide && (
              <button
                className="inline-flex items-center min-h-[44px] text-[12.5px] text-muted underline underline-offset-4 font-body cursor-pointer transition-colors duration-[var(--dur-fast)] hover:text-plum"
                onClick={onSizeGuide}
                aria-haspopup="dialog"
              >
                راهنمای سایز
              </button>
            )}
          </div>
          {/* A sold-out size stays selectable (struck through) so its restock form can be
              reached, as with colours. */}
          <div
            ref={sizeGroupRef}
            className="flex gap-2 flex-wrap"
            role="group"
            aria-label="انتخاب سایز"
            aria-describedby={sizePrompt && sizePending ? 'size-prompt' : undefined}
          >
            {sizeOptions.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`min-w-[54px] min-h-[48px] px-3.5 inline-flex items-center justify-center border rounded-sm font-body text-[13.5px] transition-colors duration-[var(--dur-fast)] text-center cursor-pointer ${s.id === effectiveSize ? 'bg-ink text-bg border-ink' : `bg-surface hover:border-ink-2 ${sizePrompt && sizePending ? 'border-sale' : 'border-rule'}`} ${
                  // Sold-out sizes are selectable (they open the restock form), so their label
                  // needs full text contrast: muted ink plus a strike-through, not a fade.
                  s.disabled
                    ? s.id === effectiveSize
                      ? 'line-through'
                      : 'text-muted line-through border-dashed'
                    : ''
                }`}
                aria-pressed={s.id === effectiveSize}
                aria-label={s.disabled ? `${s.label}، ناموجود` : undefined}
                onClick={() => {
                  setSize(s.id)
                  setSizePrompt(false)
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
          {sizePrompt && sizePending && (
            <p id="size-prompt" role="alert" className="m-0 mt-2 text-[13px] text-sale">
              سایز را انتخاب کنید
            </p>
          )}
        </div>
      )}

      {/* Stock, stated calmly: most pieces exist once, so it's the story, not an alarm. */}
      {!outOfStock && effectiveStock === 1 && (
        <p className="mt-4 mb-0 self-start inline-flex items-center gap-2 rounded-full bg-gold/15 px-3.5 py-2 text-[13px] text-copper-dark">
          <Icon name="spark" size={14} />
          <span className="text-ink-2">فقط ۱ عدد باقی مانده</span>
        </p>
      )}
      {!outOfStock && effectiveStock > 1 && effectiveStock <= 5 && (
        <p className="mt-3.5 mb-0 text-[13px] text-ink-2">{toFa(effectiveStock)} عدد موجود</p>
      )}

      {/* Cart / out-of-stock area */}
      {!priced ? (
        <p className="mb-3 mt-[22px] text-[14px] text-ink-2 leading-[1.8] px-4 py-3 rounded-[var(--radius)] bg-bg-2">
          این محصول فعلاً قابل سفارش نیست.
        </p>
      ) : outOfStock ? (
        <div className="mb-3 mt-[22px]">
          <StockNotifyForm
            productId={p.id}
            // A sold-out size may have no variant row: fall back to what is picked.
            colorId={selectedVariant ? (selectedVariant.color_id ?? undefined) : color || undefined}
            sizeId={
              !hasRealSizes
                ? undefined
                : selectedVariant
                  ? (selectedVariant.size_id ?? undefined)
                  : effectiveSize || undefined
            }
          />
        </div>
      ) : (
        <div ref={ctaRef} className="flex gap-2.5 mt-[22px] items-stretch">
          {allInCart ? (
            <a
              href="/checkout"
              className="flex-1 min-w-0 bg-ink text-bg px-5 sm:px-[26px] flex items-center justify-center sm:justify-between gap-3 rounded-full transition-colors duration-[var(--dur-fast)] hover:bg-plum min-h-[56px]"
            >
              <span className="font-medium text-[14.5px] inline-flex items-center gap-2.5 whitespace-nowrap">
                <Icon name="check" size={16} strokeWidth={2.2} />
                در سبد شماست
              </span>
              <span className="text-[13.5px] inline-flex items-center gap-1.5 whitespace-nowrap max-sm:hidden">
                تکمیل خرید
                <Icon name="arrow-left" size={15} />
              </span>
            </a>
          ) : (
            <>
              {effectiveStock > 1 && (
                <QuantityStepper
                  value={qty}
                  max={effectiveStock - (hydrated ? inCartQty : 0)}
                  onDecrement={() => setQty(Math.max(1, qty - 1))}
                  onIncrement={() => setQty(Math.max(1, Math.min(effectiveStock, qty + 1)))}
                  className="inline-flex items-center bg-surface border border-rule rounded-full p-1 [&>button]:w-11 [&>button]:h-11 sm:[&>button]:w-[48px] sm:[&>button]:h-[48px] [&>button]:rounded-full [&>button]:grid [&>button]:place-items-center [&>button]:text-ink [&>button]:transition-colors [&>button]:duration-200 hover:[&>button]:bg-bg-2 [&>span]:min-w-8 [&>span]:text-center [&>span]:font-body [&>span]:font-medium [&>span]:text-[14px]"
                />
              )}
              <button
                className="flex-1 min-w-0 bg-ink text-bg px-4 sm:px-[26px] flex items-center justify-center sm:justify-between gap-3 rounded-full transition-all duration-[var(--dur-fast)] hover:bg-plum active:scale-[0.99] min-h-[56px]"
                onClick={handleAdd}
              >
                <span className="font-medium text-[14.5px] inline-flex items-center gap-2.5 whitespace-nowrap">
                  <Icon name="bag" size={16} className="shrink-0" />
                  افزودن به سبد خرید
                </span>
                <span className="font-body text-[13px] opacity-90 whitespace-nowrap max-sm:hidden">
                  {formatToman(p.price * qty)}
                </span>
              </button>
            </>
          )}
          {heartButton}
        </div>
      )}

      {/* Sold out or unpriced: no CTA row to hold the heart, so it gets its own line. */}
      {(outOfStock || !priced) && (
        <button
          className={`mt-2.5 flex items-center gap-2 min-h-12 px-[18px] bg-surface border rounded-full text-[13.5px] w-full justify-center transition-colors duration-[var(--dur-fast)] ${wishlisted ? 'border-plum text-plum' : 'border-rule text-ink-2 hover:border-ink'}`}
          onClick={toggle}
        >
          <Icon name={wishlisted ? 'heart-filled' : 'heart'} size={15} />
          {wishlisted ? 'در علاقه‌مندی‌ها ذخیره شد' : 'افزودن به علاقه‌مندی‌ها'}
        </button>
      )}

      {/* Delivery, returns and material: three cells under the buy area, easy to scan. */}
      <ul className="list-none m-0 mt-5 p-0 grid grid-cols-3 max-[520px]:grid-cols-1 gap-px overflow-hidden rounded-[var(--radius)] bg-rule ring-1 ring-rule text-[13px]">
        {PERKS.map(({ icon, heading, body }) => (
          <li
            key={icon}
            className="flex flex-col gap-1 bg-surface px-3.5 py-3 max-[520px]:flex-row max-[520px]:items-start max-[520px]:gap-2.5"
          >
            <Icon name={icon} size={16} className="text-copper shrink-0 max-[520px]:mt-[3px]" />
            <span className="flex flex-col">
              <span className="text-ink font-medium leading-[1.5]">{heading}</span>
              <span className="text-muted leading-[1.6]">{body}</span>
            </span>
          </li>
        ))}
      </ul>

      <ShareRow productName={p.fa} />

      {/* Sticky buy bar — single-column layouts only; stands on the phone bottom nav */}
      {!outOfStock && (
        <div
          className={`lg:hidden fixed inset-x-0 bottom-[var(--nav-bar)] z-[var(--z-nav)] bg-bg/95 backdrop-blur-[10px] border-t border-rule px-[var(--pad)] pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] flex items-center gap-3 transition-transform duration-[var(--dur-panel)] ease-[var(--ease-lux)] ${ctaOffscreen ? 'translate-y-0' : 'translate-y-[calc(100%+var(--nav-bar)+80px)]'}`}
          aria-hidden={!ctaOffscreen}
          inert={!ctaOffscreen}
        >
          <div className="min-w-0 flex-1">
            <div className="text-[13px] text-muted truncate">
              {[p.fa, selectedColor?.fa, hasRealSizes ? selectedSize?.label : null]
                .filter(Boolean)
                .join(' · ')}
            </div>
            <div className="font-heading font-bold text-[17px] text-ink leading-tight whitespace-nowrap">
              {formatNumber(p.price * qty)}
              <small className="font-body font-normal text-[13px] text-muted">
                {UNIT_SPACE}تومان
              </small>
            </div>
          </div>
          {allInCart ? (
            <a
              href="/checkout"
              className="shrink-0 bg-ink text-bg px-5 min-h-[48px] rounded-full inline-flex items-center gap-2 font-medium text-[14px] whitespace-nowrap transition-colors hover:bg-plum"
              tabIndex={ctaOffscreen ? 0 : -1}
            >
              تکمیل خرید
              <Icon name="arrow-left" size={16} />
            </a>
          ) : (
            <button
              className="shrink-0 bg-ink text-bg px-5 min-h-[48px] rounded-full inline-flex items-center gap-2 font-medium text-[14px] whitespace-nowrap transition-colors hover:bg-plum active:scale-[0.98]"
              onClick={handleAdd}
              tabIndex={ctaOffscreen ? 0 : -1}
            >
              <Icon name="bag" size={16} className="shrink-0" />
              افزودن به سبد خرید
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default InfoPanel
