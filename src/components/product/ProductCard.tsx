import { useRef, useState, memo, useCallback, type FC } from 'react'

import { Illustration } from '../../illustrations'
import { flyToCart } from '../../utils/flyToCart'
import { startProductMorph, warmProductHero } from '../../utils/productMorph'
import { useWishlist } from '../../hooks/useWishlist'
import { formatNumber } from '../../utils/format'
import { imgSet, imgUrl } from '../../utils/cdnImage'
import Icon from '../icons/Icon'
import Badge from '../shared/Badge'
import Stars from './Stars'
import { hexToSwatch } from '../../utils/colorSwatch'
import { hasPrice, isSoldOut } from '../../utils/stock'
import { choiceLabel, needsChoice as needsChoiceFor } from '../../utils/productChoice'
import type { Product } from '../../types'

interface ProductCardProps {
  product: Product
  onAdd: (product: Product) => void
  priority?: boolean
  /** "list": a horizontal row (thumbnail · title, swatches, price · actions) for the «لیست» view. */
  layout?: 'grid' | 'list'
}

const IMG_SIZES = '(max-width: 720px) 50vw, (max-width: 1100px) 33vw, 370px'
const LIST_IMG_SIZES = '160px'

const QUICK_BAR_CLS =
  'product-quick absolute z-[3] cursor-pointer inset-x-2.5 bottom-2.5 h-10 rounded-full inline-flex items-center justify-center gap-2 bg-ink text-bg text-[13.5px] font-medium shadow-[var(--shadow-soft)] transition-all duration-[var(--dur-fast)] active:scale-[0.97] [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100 focus-visible:translate-y-0 [@media(hover:none)]:hidden'

const TOUCH_ADD_CLS =
  "product-quick hidden [@media(hover:none)]:grid relative z-[2] shrink-0 w-10 h-10 rounded-full place-items-center bg-ink text-bg cursor-pointer transition-transform duration-[var(--dur-fast)] active:scale-[0.92] before:absolute before:-inset-1 before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum"

const ProductCard: FC<ProductCardProps> = ({
  product,
  onAdd,
  priority = false,
  layout = 'grid',
}) => {
  const isList = layout === 'list'
  const cardRef = useRef<HTMLElement>(null)
  const { wishlisted, toggle } = useWishlist(product)
  // The second photo is only mounted after the first hover, so it never costs
  // a download for visitors who just scroll past.
  const [showAlt, setShowAlt] = useState(false)
  // Hover intent: a pointer resting on the card for a beat starts fetching the product page's
  // large photo, so the card → gallery morph lands on a loaded image. A pointer just sweeping
  // across the grid doesn't trigger it.
  const warmTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const handleMouseEnter = useCallback(() => {
    if (product.imageUrlAlt && !showAlt) {
      const img = new Image()
      img.src = imgUrl(product.imageUrlAlt, 640, 640)
      setShowAlt(true)
    }
    clearTimeout(warmTimer.current)
    warmTimer.current = setTimeout(() => warmProductHero(product.imageUrl), 120)
  }, [product.imageUrlAlt, product.imageUrl, showAlt])

  const handleMouseLeave = useCallback(() => clearTimeout(warmTimer.current), [])

  // Touch has no hover: pressing the card is the earliest signal.
  const handlePointerDown = useCallback(() => warmProductHero(product.imageUrl), [product.imageUrl])

  const handleAdd = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      const mediaEl = cardRef.current?.querySelector('.product-media')
      if (mediaEl) flyToCart(mediaEl.getBoundingClientRect())
      onAdd(product)
    },
    [onAdd, product],
  )

  // Card → gallery: name the clicked card's photo so the browser morphs it into the product
  // page's main image (the gallery carries the same name) — see utils/productMorph.
  const handleOpen = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    startProductMorph(cardRef.current)
  }, [])

  const handleWish = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      toggle()
    },
    [toggle],
  )

  const badgeKind = product.badgeKind ?? 'new'
  const badgeLabel = product.badge
  const hasDiscount = product.oldPrice != null && product.oldPrice > product.price
  const discountPct = hasDiscount
    ? Math.round(((product.oldPrice! - product.price) / product.oldPrice!) * 100)
    : 0

  // No low-stock line on cards: most of the catalogue holds 1–2 units, so a
  // "only N left" warning landed on nearly every card and stopped meaning anything.
  // The product page still states the exact stock.
  const priced = hasPrice(product)
  const soldOut = isSoldOut(product) || !priced
  // A lone swatch is not a choice, so colours only show when there are two or more.
  const swatches = (product.colors?.length ?? 0) > 1 ? product.colors!.slice(0, 4) : []
  const moreColors = (product.colors?.length ?? 0) - swatches.length
  const hasReviews = (product.reviewCount ?? 0) > 0

  const href = `/product/${product.slug ?? product.id}`
  // The card can't pick a colour or a size, so such a piece is chosen on its page instead.
  const choice = needsChoiceFor(product)
  const needsChoice = choice !== null
  const choiceText = choice ? choiceLabel(choice) : ''
  const quickLabel = choice ? `${choiceText} ${product.fa}` : `افزودن ${product.fa} به سبد`

  // "Stretched link" card: the title's link covers the whole card via ::after, so the
  // wishlist / add-to-cart buttons can be real siblings instead of buttons nested inside
  // an <a> (invalid HTML that screen readers announce as one confusing control).
  return (
    <article
      className={`relative min-w-0 group flex ${isList ? 'product-card-list flex-row items-stretch gap-[clamp(12px,2.5vw,24px)] pb-[clamp(16px,2.5vw,24px)] border-b border-rule' : 'flex-col flex-1'}`}
      ref={cardRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onPointerDown={handlePointerDown}
    >
      {/* Media */}
      <div
        className={`product-media relative bg-bg-2 aspect-square overflow-hidden rounded-[var(--radius)] group-has-[a:focus-visible]:ring-2 group-has-[a:focus-visible]:ring-plum ${isList ? 'w-[clamp(112px,22vw,160px)] shrink-0 self-start' : ''}`}
      >
        {/* Badges */}
        {(badgeLabel || hasDiscount) && (
          <div className="product-badge absolute top-2.5 end-2.5 flex flex-col gap-1.5 items-end z-[3] pointer-events-none">
            {hasDiscount && <Badge label={`−${formatNumber(discountPct)}٪`} kind="sale" />}
            {badgeLabel && <Badge label={badgeLabel} kind={badgeKind} />}
          </div>
        )}

        {/* Wishlist — visible at rest. A heart that only appears on hover is easy to miss. */}
        <button
          className="absolute top-1 start-1 z-[3] w-11 h-11 grid place-items-center cursor-pointer"
          aria-label={wishlisted ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
          aria-pressed={wishlisted}
          onClick={handleWish}
        >
          <span
            className={`w-[34px] h-[34px] rounded-full bg-surface/90 backdrop-blur-[8px] shadow-[var(--shadow-soft)] grid place-items-center transition-colors duration-[var(--dur-fast)] ${wishlisted ? 'text-sale' : 'text-ink hover:text-sale'}`}
          >
            <Icon name={wishlisted ? 'heart-filled' : 'heart'} size={15} strokeWidth={1.7} />
          </span>
        </button>

        {/* Product image(s) */}
        <div
          className={`product-photo absolute inset-0 flex items-center justify-center text-ink-2 [&>svg]:w-[60%] [&>svg]:h-auto transition-transform duration-[var(--dur-panel)] ease-[var(--ease-lux)] group-hover:scale-[1.04] ${soldOut ? 'opacity-60' : ''}`}
        >
          {product.imageUrl ? (
            <>
              <img
                {...imgSet(product.imageUrl, {
                  widths: [320, 480, 640],
                  ratio: 1,
                  sizes: isList ? LIST_IMG_SIZES : IMG_SIZES,
                })}
                alt={product.fa}
                width={640}
                height={640}
                loading={priority ? 'eager' : 'lazy'}
                fetchPriority={priority ? 'high' : 'auto'}
                decoding="async"
                className="w-full h-full object-cover"
              />
              {showAlt && product.imageUrlAlt && (
                <img
                  {...imgSet(product.imageUrlAlt, {
                    widths: [320, 480, 640],
                    ratio: 1,
                    sizes: isList ? LIST_IMG_SIZES : IMG_SIZES,
                  })}
                  alt=""
                  aria-hidden="true"
                  width={640}
                  height={640}
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-[var(--dur-panel)] ease-[var(--ease-lux)] group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <Illustration name={product.illus} />
          )}
        </div>

        {/* Quick add (pointer devices): a full-width bar that slides up on hover/focus. Touch
            screens have no hover, so there it lives in the price row instead of covering
            the photo. */}
        {!isList && !soldOut && needsChoice && (
          <a href={href} onClick={handleOpen} className={QUICK_BAR_CLS} aria-label={quickLabel}>
            <Icon name="bag" size={16} strokeWidth={1.7} />
            {choiceText}
          </a>
        )}
        {!isList && !soldOut && !needsChoice && (
          <button className={QUICK_BAR_CLS} onClick={handleAdd} aria-label={quickLabel}>
            <Icon name="bag" size={16} strokeWidth={1.7} />
            افزودن
          </button>
        )}
        {soldOut && (
          <span className="absolute bottom-2.5 start-2.5 z-[3] pointer-events-none rounded-full bg-surface/90 px-3 py-1 text-[13px] text-ink-2 backdrop-blur-[8px]">
            ناموجود
          </span>
        )}
      </div>

      {/* Body */}
      <div className={`px-0.5 flex flex-col gap-2 flex-1 min-w-0 ${isList ? 'py-1' : 'pt-3'}`}>
        {/* Titles are body text, not headings: the body face stays legible over two lines
            at small sizes, where a heading face turns into a dense block. */}
        <h3 className="font-body text-[14.5px] sm:text-[15.5px] font-medium leading-[1.6] text-ink m-0 line-clamp-2 transition-colors duration-[var(--dur-fast)] group-hover:text-plum">
          <a
            href={href}
            onClick={handleOpen}
            className="outline-none after:absolute after:inset-0 after:z-[1] after:content-['']"
          >
            {product.fa}
          </a>
        </h3>

        {/* Rating and colours, only when there is one: an always-present empty row left a dead
            band above every price. Prices still line up across a row because the card
            stretches to the row's height and the price row is pushed down with mt-auto.
            A star score needs a few reviews; one or two is a count, not a rating. */}
        {(hasReviews || swatches.length > 0) && (
          <div className="flex items-center justify-between gap-2 min-h-5">
            {(product.reviewCount ?? 0) >= 3 && product.rating != null ? (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-muted">
                <span className="text-copper">
                  <Stars value={product.rating} size={12} />
                </span>
                <span className="[font-feature-settings:'tnum']">
                  ({formatNumber(product.reviewCount ?? 0)})
                </span>
              </span>
            ) : (product.reviewCount ?? 0) > 0 ? (
              <span className="text-[13px] text-muted [font-feature-settings:'tnum']">
                {formatNumber(product.reviewCount ?? 0)} نظر
              </span>
            ) : (
              <span />
            )}
            {swatches.length > 0 && (
              <span
                className="inline-flex items-center gap-1"
                role="list"
                aria-label="رنگ‌های موجود"
              >
                {swatches.map((c) => (
                  <span
                    key={c.id}
                    role="listitem"
                    title={c.name}
                    aria-label={c.name}
                    className="w-3.5 h-3.5 rounded-full ring-1 ring-inset ring-ink/20"
                    style={{ background: hexToSwatch(c.hex) }}
                  />
                ))}
                {moreColors > 0 && (
                  <span className="text-[12px] text-muted ms-0.5">+{formatNumber(moreColors)}</span>
                )}
              </span>
            )}
          </div>
        )}

        <div className="flex items-end justify-between gap-2 mt-auto">
          <div className="min-w-0 flex items-baseline gap-x-1.5 gap-y-1 flex-wrap [font-feature-settings:'tnum']">
            {/* Number and unit are siblings so «تومان» can sit under the price on phone grid
                cards — always, so every card in a row reads the same — instead of a long
                price running into the bag button. */}
            <span
              className={`font-heading text-[16px] sm:text-[17.5px] font-bold leading-none whitespace-nowrap ${hasDiscount ? 'text-sale' : 'text-ink'}`}
            >
              {priced ? formatNumber(product.price) : '—'}
            </span>
            {priced && (
              <small
                className={`text-[12.5px] leading-none font-normal text-muted font-body whitespace-nowrap ${isList ? '' : 'max-[480px]:basis-full'}`}
              >
                تومان
              </small>
            )}
            {hasDiscount && (
              <span className="text-muted line-through text-[13px] leading-none">
                <span className="sr-only">قیمت قبلی: </span>
                {formatNumber(product.oldPrice!)}
              </span>
            )}
          </div>
          {/* Touch quick add: a round bag button beside the price, off the photo. The
              ::before widens the hit area to 48px without making the row taller. */}
          {/* List rows have room beside the price, so the action is always shown there. */}
          {isList && !soldOut && (
            <ListAction
              choiceText={choiceText}
              href={href}
              label={quickLabel}
              onOpen={handleOpen}
              onAdd={handleAdd}
            />
          )}
          {/* Pieces that need a colour or size get the same button, opening their page: a
              card with no action beside its price looked broken next to one that had it. */}
          {!isList && !soldOut && needsChoice && (
            <a href={href} onClick={handleOpen} className={TOUCH_ADD_CLS} aria-label={quickLabel}>
              <Icon name="bag" size={17} strokeWidth={1.7} />
            </a>
          )}
          {!isList && !soldOut && !needsChoice && (
            <button className={TOUCH_ADD_CLS} onClick={handleAdd} aria-label={quickLabel}>
              <Icon name="bag" size={17} strokeWidth={1.7} />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

const LIST_ACTION_CLS =
  'relative z-[2] shrink-0 inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-full bg-ink text-bg text-[13px] font-medium cursor-pointer transition-transform duration-[var(--dur-fast)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum'

/** The list row's action: «افزودن», or «انتخاب رنگ/سایز» (to its page) when a choice is needed. */
const ListAction: FC<{
  /** Empty when nothing needs choosing. */
  choiceText: string
  href: string
  label: string
  onOpen: (e: React.MouseEvent) => void
  onAdd: (e: React.MouseEvent) => void
}> = ({ choiceText, href, label, onOpen, onAdd }) =>
  choiceText ? (
    <a href={href} onClick={onOpen} className={LIST_ACTION_CLS} aria-label={label}>
      <Icon name="bag" size={15} strokeWidth={1.7} />
      <span className="max-[480px]:sr-only">{choiceText}</span>
    </a>
  ) : (
    <button type="button" onClick={onAdd} className={LIST_ACTION_CLS} aria-label={label}>
      <Icon name="bag" size={15} strokeWidth={1.7} />
      <span className="max-[480px]:sr-only">افزودن</span>
    </button>
  )

export default memo(ProductCard)
