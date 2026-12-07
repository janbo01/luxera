import { useEffect, useRef, useState, type FC } from 'react'

import Icon from '../icons/Icon'
import { Illustration } from '../../illustrations'
import { BTN_GHOST_CLS } from '../ui/Button'
import { formatToman, toFa } from '../../utils/format'
import { useDialog } from '../../hooks/useDialog'
import { useCart } from '../../hooks/useCart'
import { usePathname } from '../../hooks/usePathname'
import QuantityStepper from '../shared/QuantityStepper'
import CartGift from './CartGift'
import CartLineNotice from './CartLineNotice'
import { SHIPPING_LABEL, SHIPPING_NOTE } from '../../data/shipping'
import { GIFT_WRAP_PRICE } from '../../data/checkout'
import { useCartStore } from '../../store/cartStore'
import type { CartItem } from '../../types'
import { imgUrl } from '../../utils/cdnImage'
import { variantLabel } from '../../utils/variant'

const CartDrawer: FC = () => {
  const { items, isOpen, subtotal, totalQty, increment, decrement, remove, closeCart } = useCart()

  // On /checkout the drawer is opened over the form («ویرایش سبد»): navigating to /checkout
  // again would remount the client-only page and wipe the address, shipping and coupon.
  const onCheckout = usePathname().replace(/\/+$/, '') === '/checkout'
  const restore = useCartStore((s) => s.restore)
  const giftWrap = useCartStore((s) => s.gift.wrap)
  const lineNotes = useCartStore((s) => s.lineNotes)
  const [removed, setRemoved] = useState<{ item: CartItem; index: number } | null>(null)
  const removeLine = (item: CartItem) => {
    setRemoved({ item, index: items.findIndex((x) => x.key === item.key) })
    remove(item.key)
  }

  const drawerRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const touchStartX = useRef(0)
  const touchStartY = useRef(0)
  /** null until the gesture's axis is known; false = vertical scroll, leave the drawer alone. */
  const swiping = useRef<boolean | null>(null)
  const touchStartMs = useRef(0)
  const dragX = useRef(0)
  const drawerW = useRef(0)

  // `inert` keeps the off-screen drawer out of the tab order and the a11y tree.
  useEffect(() => {
    if (drawerRef.current) drawerRef.current.inert = !isOpen
  }, [isOpen])
  useDialog(drawerRef, isOpen, closeCart, { keep: [overlayRef] })

  useEffect(() => {
    if (!isOpen && drawerRef.current) {
      drawerRef.current.style.transition = ''
      drawerRef.current.style.transform = ''
    }
    if (!isOpen && overlayRef.current) {
      overlayRef.current.style.transition = ''
      overlayRef.current.style.opacity = ''
    }
  }, [isOpen])

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
    touchStartY.current = e.touches[0].clientY
    touchStartMs.current = e.timeStamp
    dragX.current = 0
    swiping.current = null
    // Cache drawer width once — avoids reading window.innerWidth after style writes (forced reflow)
    drawerW.current = Math.min(440, window.innerWidth)
  }

  const onTouchMove = (e: React.TouchEvent) => {
    const dx = e.touches[0].clientX - touchStartX.current
    const dy = e.touches[0].clientY - touchStartY.current
    // Lock the axis once: only a clearly horizontal, rightward drag moves the drawer,
    // so a fast diagonal scroll through a long cart never closes it.
    if (swiping.current === null) {
      if (Math.abs(dx) <= 10 && Math.abs(dy) <= 10) return
      swiping.current = dx > 10 && Math.abs(dx) > Math.abs(dy) * 1.5
    }
    if (!swiping.current || dx <= 0) return
    dragX.current = dx
    const el = drawerRef.current
    const ov = overlayRef.current
    if (!el) return
    el.style.transition = 'none'
    el.style.transform = `translateX(${dx}px)`
    if (ov) {
      const opacity = Math.max(0, 1 - dx / drawerW.current)
      ov.style.transition = 'none'
      ov.style.opacity = String(opacity)
    }
  }

  const onTouchEnd = (e: React.TouchEvent) => {
    const dx = swiping.current ? dragX.current : 0
    swiping.current = null
    const dt = e.timeStamp - touchStartMs.current
    const velocity = dt > 0 ? dx / dt : 0
    const w = drawerW.current
    const el = drawerRef.current
    const ov = overlayRef.current
    if (!el) return

    if (dx > w * 0.4 || velocity > 0.5) {
      el.style.transition = 'transform var(--dur-fast) var(--ease-lux)'
      el.style.transform = 'translateX(100%)'
      if (ov) {
        ov.style.transition = 'opacity var(--dur-fast) var(--ease-lux)'
        ov.style.opacity = '0'
      }
      setTimeout(closeCart, 180)
    } else {
      el.style.transition = 'transform var(--dur-fast) var(--ease-lux)'
      el.style.transform = 'translateX(0)'
      if (ov) {
        ov.style.transition = ''
        ov.style.opacity = ''
      }
    }
    dragX.current = 0
  }

  return (
    <>
      {/* Overlay */}
      <div
        ref={overlayRef}
        className={`fixed inset-0 scrim z-[var(--z-drawer)] transition-opacity duration-[var(--dur-panel)] ease-[var(--ease-lux)] ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={closeCart}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div
        ref={drawerRef}
        className={`fixed top-0 bottom-0 start-0 w-[min(440px,100vw)] bg-surface z-[var(--z-drawer)] flex flex-col transition-[transform,box-shadow] duration-[var(--dur-panel)] ease-[var(--ease-lux)] ${isOpen ? 'translate-x-0 shadow-[-6px_0_40px_color-mix(in_srgb,var(--color-ink)_10%,transparent)]' : 'translate-x-full shadow-none'}`}
        role="dialog"
        aria-modal="true"
        aria-label="سبد خرید"
        aria-hidden={!isOpen || undefined}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {/* Head */}
        <div className="flex items-center justify-between px-7 py-6 border-b border-rule">
          <h2 className="font-heading font-bold text-[22px] leading-none m-0 flex items-baseline gap-2.5">
            سبد خرید
            <small className="font-body text-[13px] text-muted font-normal">
              {toFa(totalQty)} قطعه
            </small>
          </h2>
          <button
            className="w-[48px] h-[48px] flex items-center justify-center border border-rule rounded-full transition-colors duration-[var(--dur-fast)] hover:bg-plate"
            onClick={closeCart}
            aria-label="بستن"
          >
            <Icon name="close" size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-7 py-2">
          {removed && !items.some((x) => x.key === removed.item.key) && (
            <div
              className="flex items-center justify-between gap-3 py-3 border-b border-rule text-[13px] text-ink-2"
              role="status"
            >
              <span className="min-w-0 truncate">«{removed.item.fa}» از سبد حذف شد.</span>
              <button
                type="button"
                className="shrink-0 min-h-11 px-3 rounded-full font-medium text-ink hover:bg-bg-2"
                onClick={() => {
                  restore(removed.item, removed.index)
                  setRemoved(null)
                }}
              >
                بازگرداندن
              </button>
            </div>
          )}
          {items.length === 0 ? (
            <div className="flex flex-col items-center text-center py-20 px-5 text-muted">
              <span className="w-[72px] h-[72px] rounded-full bg-copper/10 text-copper-dark grid place-items-center">
                <Icon name="bag" size={28} strokeWidth={1.4} />
              </span>
              <h3 className="font-heading font-bold text-[20px] text-ink mt-5 mb-2">
                سبد شما خالی است
              </h3>
              <p className="text-[13.5px] leading-[1.8] max-w-[26ch] mx-auto mt-0 mb-6">
                قطعه‌هایی را که دوست دارید به سبد خرید اضافه کنید.
              </p>
              <button className={BTN_GHOST_CLS} onClick={closeCart}>
                بازگشت به فروشگاه
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className="grid grid-cols-[80px_1fr_auto] gap-4 py-5 border-b border-rule items-start"
              >
                <a
                  href={`/product/${item.slug ?? item.id}`}
                  onClick={closeCart}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="bg-plate aspect-square flex items-center justify-center text-ink rounded-[var(--radius)] overflow-hidden [&>svg]:w-[70%] [&>svg]:h-auto"
                >
                  {item.imageUrl ? (
                    <img
                      src={imgUrl(item.imageUrl, 160, 160)}
                      alt=""
                      width={80}
                      height={80}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Illustration name={item.illus} />
                  )}
                </a>
                <div>
                  <a
                    href={`/product/${item.slug ?? item.id}`}
                    onClick={closeCart}
                    className="block text-[13.5px] font-medium text-ink mb-1 leading-[1.5] hover:underline underline-offset-4"
                  >
                    {item.fa}
                  </a>
                  {variantLabel(item.variant) && (
                    <div className="text-[13px] text-muted mt-1.5">
                      {variantLabel(item.variant)}
                    </div>
                  )}
                  <CartLineNotice
                    note={lineNotes[item.key]}
                    price={item.price}
                    className="mt-1.5"
                  />
                  <QuantityStepper
                    value={item.qty}
                    max={item.stockCount}
                    itemName={item.fa}
                    onDecrement={() => decrement(item.key)}
                    onIncrement={() => increment(item.key)}
                    className="inline-flex items-center gap-1 mt-2.5 border border-rule rounded-full p-0.5 text-[14px] [font-feature-settings:'tnum'] [&>button]:w-11 [&>button]:h-11 [&>button]:rounded-full [&>button]:flex [&>button]:items-center [&>button]:justify-center [&>button]:text-muted hover:[&>button]:text-ink"
                  />
                </div>
                <div className="text-end text-[13px] [font-feature-settings:'tnum'] flex flex-col items-end gap-2">
                  <span>{formatToman(item.price * item.qty)}</span>
                  <button
                    type="button"
                    className="w-11 h-11 -me-2.5 grid place-items-center rounded-full text-muted transition-colors duration-[var(--dur-fast)] hover:text-sale hover:bg-bg-2"
                    onClick={() => removeLine(item)}
                    aria-label={`حذف ${item.fa} از سبد`}
                  >
                    <Icon name="trash" size={17} />
                  </button>
                </div>
              </div>
            ))
          )}
          {items.length > 0 && <CartGift />}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-rule px-7 pt-6 pb-7 bg-surface">
            <div className="flex flex-col gap-2 mb-[18px] text-[13px]">
              {giftWrap && (
                <div className="flex justify-between text-muted">
                  <span>جمع کالاها</span>
                  <span>{formatToman(subtotal)}</span>
                </div>
              )}
              <div className="flex justify-between gap-4 text-muted">
                <span>ارسال</span>
                <span className="text-end">
                  {SHIPPING_LABEL}
                  <span className="block text-[12px]">{SHIPPING_NOTE}</span>
                </span>
              </div>
              {giftWrap && (
                <div className="flex justify-between text-muted">
                  <span>بسته‌بندی هدیه</span>
                  <span>{formatToman(GIFT_WRAP_PRICE)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink pt-3 mt-1.5 border-t border-rule text-base font-medium [font-feature-settings:'tnum']">
                <span>قابل پرداخت</span>
                <span>{formatToman(subtotal + (giftWrap ? GIFT_WRAP_PRICE : 0))}</span>
              </div>
            </div>
            {onCheckout ? (
              <button
                type="button"
                className="block w-full text-center bg-plum text-bg py-4 text-sm font-medium border border-plum rounded-full transition-colors duration-[var(--dur-fast)] hover:bg-plum-dark hover:border-plum-dark"
                onClick={closeCart}
              >
                بازگشت به پرداخت
              </button>
            ) : (
              <a
                href="/checkout"
                className="block w-full text-center bg-plum text-bg py-4 text-sm font-medium border border-plum rounded-full transition-colors duration-[var(--dur-fast)] hover:bg-plum-dark hover:border-plum-dark"
                onClick={closeCart}
              >
                تکمیل سفارش
              </a>
            )}
            <button
              className="block text-center w-full mt-2 min-h-11 text-[13px] text-muted underline underline-offset-4 transition-colors duration-[var(--dur-fast)] hover:text-ink"
              onClick={closeCart}
            >
              ادامه‌ی خرید
            </button>
          </div>
        )}
      </div>
    </>
  )
}

export default CartDrawer
