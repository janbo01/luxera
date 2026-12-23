import { type FC, useState, useMemo, useRef, useEffect } from 'react'
import { useAuthStore } from '../../store/authStore'
import { useCartStore } from '../../store/cartStore'
import { initiatePayment, paymentErrorMessage, preferredProvider } from '../../api/payment'
import { adaptProduct, getProduct, type ApiProductDetail } from '../../api/product'
import { rememberPendingPayment } from '../../utils/pendingPayment'
import { scrollBehavior } from '../../utils/motion'
import { hasPrice } from '../../utils/stock'
import { imgUrl } from '../../utils/cdnImage'
import { formatNumber, formatToman, toFa, toLatinDigits, UNIT_SPACE } from '../../utils/format'
import type { CartVariant, Order, Product } from '../../types'
import LoadError from '../shared/LoadError'
import Icon from '../icons/Icon'
import { BTN_CLS } from '../ui/Button'
import {
  BTN_MUTE,
  BTN_PRIMARY,
  BTN_SM,
  IcoBag,
  IcoCard,
  IcoCheck,
  IcoChevDown,
  IcoCopy,
  IcoReorder,
  IcoSearch,
  IcoStar,
  IcoTruck,
  PILL_BASE,
  PILL_COLORS,
  SELECT_BG,
  SELECT_CLS,
  STATUS_FA,
  STATUS_PILL,
  CANCELLED_STEPS,
  ORDER_STEPS,
  STEP_REACHED,
  illusSvg,
  orderLabel,
} from './shared'

/** Puts an old order back in the cart at today's price and stock, with the same colour/size.
 *  Lines that are gone, sold out or whose option can't be told apart are left out. */
async function reorderItems(
  order: Order,
  addItem: (p: Product, variant?: CartVariant) => void,
): Promise<{ added: number; skipped: number }> {
  let added = 0
  let skipped = 0
  const fetched = await Promise.all(
    order.items.map((it) => getProduct(it.productId).catch((): ApiProductDetail | null => null)),
  )
  for (const [i, item] of order.items.entries()) {
    const api = fetched[i]
    if (!api) {
      skipped++
      continue
    }
    const product = adaptProduct(api)
    if (!hasPrice(product)) {
      skipped++
      continue
    }
    const variants = api.variants ?? []
    // Older orders didn't keep the variant: only a single-variant piece is unambiguous.
    const v = item.variantId
      ? variants.find((x) => x.id === item.variantId)
      : variants.length === 1
        ? variants[0]
        : undefined
    if (!v && variants.length > 0) {
      skipped++
      continue
    }
    const stock = v ? v.quantity : (product.stockCount ?? 1)
    if (stock < 1) {
      skipped++
      continue
    }
    const sizeLabel = v?.size_id ? api.sizes?.find((s) => s.id === v.size_id)?.value : undefined
    const variant: CartVariant | undefined = v
      ? {
          id: v.id,
          color: v.color_id ? api.colors?.find((c) => c.id === v.color_id)?.name : undefined,
          // One-size pieces store a placeholder size («-»); it isn't worth showing.
          size: sizeLabel && /[\p{L}\p{N}]/u.test(sizeLabel) ? sizeLabel : undefined,
        }
      : undefined
    const qty = Math.min(item.qty, stock)
    for (let n = 0; n < qty; n++) addItem({ ...product, stockCount: stock }, variant)
    added++
  }
  return { added, skipped }
}

const ORDER_SKELETON = (
  <div
    className="flex flex-col gap-3 animate-pulse"
    aria-busy="true"
    role="status"
    aria-label="در حال بارگذاری سفارش‌ها"
  >
    {[0, 1, 2].map((i) => (
      <div key={i} className="h-[78px] rounded-[var(--radius)] bg-plate" />
    ))}
  </div>
)

interface OrdersPaneProps {
  /** Where the order list stands; until it's ready the pane must not say «no orders». */
  state: 'loading' | 'ready' | 'error'
  onRetry: () => void
  /** Open with this order expanded (from the overview). */
  focusOrderId?: string | null
}

// ─── Orders Pane ──────────────────────────────────────────────────────────────
const OrdersPane: FC<OrdersPaneProps> = ({ state, onRetry, focusOrderId }) => {
  const orders = useAuthStore((s) => s.orders)
  const addItem = useCartStore((s) => s.addItem)
  const openCart = useCartStore((s) => s.openCart)
  // undefined until the shopper opens or closes one: until then the asked-for order (or the
  // newest) is open, even when the list arrives after the pane mounted.
  const [picked, setExpanded] = useState<string | null | undefined>(undefined)
  const expanded = picked === undefined ? (focusOrderId ?? orders[0]?.id ?? null) : picked
  const focusShown = useRef(false)
  useEffect(() => {
    if (!focusOrderId || focusShown.current || !orders.some((o) => o.id === focusOrderId)) return
    focusShown.current = true
    document
      .getElementById(`order-${focusOrderId}-head`)
      ?.scrollIntoView({ block: 'start', behavior: scrollBehavior() })
  }, [focusOrderId, orders])
  // Opening an order closes the one above it, so the content shifts: bring the opened order's
  // head to the top of the view when it ended up hidden under the header or low on the screen.
  useEffect(() => {
    if (!picked) return
    const head = document.getElementById(`order-${picked}-head`)
    if (!head) return
    const top = head.getBoundingClientRect().top
    if (top < 96 || top > window.innerHeight * 0.45) {
      head.scrollIntoView({ block: 'start', behavior: scrollBehavior() })
    }
  }, [picked])
  const [filter, setFilter] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [dateRange, setDateRange] = useState('all')
  const cartItems = useCartStore((s) => s.items)
  const [payingId, setPayingId] = useState<string | null>(null)
  const [payError, setPayError] = useState('')
  const [payErrorFor, setPayErrorFor] = useState<string | null>(null)
  const [reorderingId, setReorderingId] = useState<string | null>(null)
  const [reorderNote, setReorderNote] = useState<{ id: string; text: string } | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(copyTimer.current), [])

  const copyTracking = (order: Order) => {
    navigator.clipboard
      ?.writeText(order.trackingCode ?? '')
      .then(() => {
        setCopiedId(order.id)
        clearTimeout(copyTimer.current)
        copyTimer.current = setTimeout(() => setCopiedId(null), 2000)
      })
      .catch(() => {})
  }

  const reorder = async (order: Order) => {
    setReorderingId(order.id)
    setReorderNote(null)
    const { added, skipped } = await reorderItems(order, addItem)
    setReorderingId(null)
    if (added === 0) {
      setReorderNote({
        id: order.id,
        text: 'در حال حاضر هیچ‌کدام از قطعه‌های این سفارش موجود نیست.',
      })
      return
    }
    if (skipped > 0)
      setReorderNote({ id: order.id, text: `${toFa(skipped)} مورد دیگر موجود نیست.` })
    openCart()
  }

  // An unpaid order is paid as it stands; checkout would place a second one.
  const payOrder = async (order: Order) => {
    setPayingId(order.id)
    setPayError('')
    try {
      const provider = await preferredProvider()
      if (!provider) throw new Error('no gateway')
      const payment = await initiatePayment({ order_id: order.id, provider })
      const ids = new Set(order.items.map((it) => it.productId))
      rememberPendingPayment(
        order.id,
        cartItems.filter((it) => ids.has(it.id)).map((it) => it.key),
      )
      window.location.assign(payment.redirect_url)
    } catch (err) {
      setPayError(
        err instanceof Error && err.message === 'no gateway'
          ? 'درگاه پرداخت در دسترس نیست. چند لحظه دیگر دوباره تلاش کنید.'
          : paymentErrorMessage(err),
      )
      setPayErrorFor(order.id)
      setPayingId(null)
    }
  }

  const filtered = useMemo(() => {
    let result = orders
    if (filter === 'transit')
      result = result.filter((o) => o.status === 'shipped' || o.status === 'processing')
    else if (filter === 'delivered') result = result.filter((o) => o.status === 'delivered')
    else if (filter === 'cancelled') result = result.filter((o) => o.status === 'cancelled')
    if (search.trim()) {
      // Cards show «سفارش ۱۰۴۸»: Persian digits typed by the shopper must match the number.
      const raw = search.trim().toLowerCase()
      const q = toLatinDigits(raw)
      result = result.filter(
        (o) =>
          (o.number != null && String(o.number).includes(q)) ||
          o.id.toLowerCase().includes(q) ||
          o.items.some((it) => it.name.toLowerCase().includes(raw)) ||
          (o.trackingCode ?? '').toLowerCase().includes(q),
      )
    }
    if (dateRange !== 'all') {
      const now = new Date()
      const months = dateRange === '6m' ? 6 : 12
      const cutoff = new Date(now.getFullYear(), now.getMonth() - months, now.getDate())
      result = result.filter((o) => new Date(o.createdAt) >= cutoff)
    }
    return result
  }, [orders, filter, search, dateRange])

  const chips = useMemo(
    () => [
      { key: 'all', label: 'همه', count: orders.length },
      {
        key: 'transit',
        label: 'در راه',
        count: orders.filter((o) => o.status === 'shipped' || o.status === 'processing').length,
      },
      {
        key: 'delivered',
        label: 'تحویل شده',
        count: orders.filter((o) => o.status === 'delivered').length,
      },
      {
        key: 'cancelled',
        label: 'لغو شده',
        count: orders.filter((o) => o.status === 'cancelled').length,
      },
    ],
    [orders],
  )

  // No orders yet: a search box and status filters over nothing are noise; point to the shop.
  if (state === 'ready' && orders.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 text-center bg-surface border border-rule rounded-[var(--radius)] px-6 py-14">
        <span className="w-14 h-14 rounded-full bg-bg-2 grid place-items-center text-plum">
          <Icon name="bag" size={22} />
        </span>
        <h2 className="t-h3 m-0 text-ink">هنوز سفارشی ثبت نکرده‌اید</h2>
        <p className="m-0 text-[14px] text-muted max-w-[36ch] leading-[1.8]">
          سفارش‌هایتان با وضعیت ارسال و کد رهگیری این‌جا دیده می‌شوند.
        </p>
        <a href="/category/new" className={`${BTN_CLS} mt-2`}>
          دیدن تازه‌ترین مدل‌ها
        </a>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3.5">
      {/* Toolbar */}
      <div className="flex items-center gap-2.5 flex-wrap bg-surface border border-rule rounded-[var(--radius)] px-[18px] py-3.5">
        <div className="flex-1 min-w-[220px] flex items-center gap-2 px-3.5 min-h-11 bg-bg border border-field rounded-full text-[13px] text-muted transition-[border-color] focus-within:border-ink [&_svg]:shrink-0">
          <IcoSearch />
          <input
            type="search"
            aria-label="جست‌وجو در سفارش‌ها"
            className="flex-1 min-w-0 min-h-11 bg-transparent border-0 outline-none text-ink text-[13px] text-start font-body"
            placeholder="شماره سفارش یا نام محصول"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {chips.map((c) => (
            <button
              key={c.key}
              className={`min-h-11 px-[15px] py-2 rounded-full text-[13px] border transition cursor-pointer inline-flex items-center gap-1.5 font-body ${
                filter === c.key
                  ? 'bg-ink text-bg border-ink'
                  : 'bg-bg text-ink-2 border-rule hover:border-ink'
              }`}
              aria-pressed={filter === c.key}
              onClick={() => setFilter(c.key)}
            >
              {c.label}
              <span className="font-mono text-[12px] opacity-70">{toFa(c.count)}</span>
            </button>
          ))}
        </div>
        <select
          className={`${SELECT_CLS} w-auto min-h-11 text-[13px]`}
          aria-label="بازه‌ی زمانی"
          style={{ backgroundImage: SELECT_BG, padding: '9px 14px 9px 36px' }}
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
        >
          <option value="all">همه زمان‌ها</option>
          <option value="6m">۶ ماه گذشته</option>
          <option value="12m">یک سال گذشته</option>
        </select>
      </div>

      {/* Order list */}
      <div className="flex flex-col gap-3">
        {state === 'loading' && orders.length === 0 && ORDER_SKELETON}
        {state === 'error' && orders.length === 0 && (
          <LoadError what="سفارش‌ها" onRetry={onRetry} />
        )}
        {state === 'ready' && filtered.length === 0 && (
          <div className="flex flex-col items-center gap-3 text-center py-14 text-muted text-sm">
            سفارشی با این فیلتر پیدا نشد.
            <button
              type="button"
              className={`${BTN_MUTE} ${BTN_SM} min-h-11`}
              onClick={() => {
                setFilter('all')
                setSearch('')
                setDateRange('all')
              }}
            >
              نمایش همه‌ی سفارش‌ها
            </button>
          </div>
        )}
        {filtered.map((order) => {
          const isOpen = expanded === order.id
          const steps = order.status === 'cancelled' ? CANCELLED_STEPS : ORDER_STEPS
          const doneIdx = STEP_REACHED[order.status]
          const bodyId = `order-${order.id}`
          return (
            <article
              key={order.id}
              className="bg-surface border border-rule rounded-[var(--radius)] overflow-hidden"
            >
              {/* Head */}
              <button
                type="button"
                id={`${bodyId}-head`}
                aria-expanded={isOpen}
                aria-controls={bodyId}
                className="scroll-mt-28 w-full text-start grid grid-cols-[auto_1fr_auto_auto_auto] gap-[18px] items-center px-[22px] py-[18px] cursor-pointer transition-colors hover:bg-surface-2 max-[1100px]:grid-cols-[1fr_auto_auto]"
                onClick={() => setExpanded(isOpen ? null : order.id)}
              >
                <span className="flex max-[1100px]:hidden" aria-hidden="true">
                  {order.items.slice(0, 2).map((item, i) => (
                    <span
                      key={i}
                      className="w-[42px] h-[42px] rounded-sm bg-bg-2 grid place-items-center text-ink-2 border-2 border-surface -ms-3 first:ms-0 overflow-hidden"
                    >
                      {item.image ? (
                        <img
                          src={imgUrl(item.image, 84, 84)}
                          alt=""
                          width={38}
                          height={38}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <svg
                          viewBox="0 0 100 100"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.4"
                          className="w-[34px] h-[34px]"
                        >
                          {illusSvg(item.illus)}
                        </svg>
                      )}
                    </span>
                  ))}
                  {order.items.length > 2 && (
                    <span className="w-[42px] h-[42px] rounded-sm bg-ink text-bg font-mono text-[12px] font-semibold grid place-items-center border-2 border-surface -ms-3">
                      {toFa(order.items.length - 2)}+
                    </span>
                  )}
                </span>
                <span className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-[14px] font-semibold text-ink [font-variant-numeric:tabular-nums]">
                    سفارش {orderLabel(order)}
                  </span>
                  <span className="text-[12px] text-muted font-mono">
                    {order.date} · {toFa(order.items.reduce((n, it) => n + it.qty, 0))} قطعه
                  </span>
                </span>
                <span className={`${PILL_BASE} ${PILL_COLORS[STATUS_PILL[order.status]]}`}>
                  {STATUS_FA[order.status]}
                </span>
                <span className="font-heading text-[16px] font-bold whitespace-nowrap max-[1100px]:col-start-1 max-[1100px]:row-start-2 max-[1100px]:-mt-3 max-[1100px]:text-[14.5px]">
                  {formatNumber(order.total)}
                  <small className="text-[13px] font-normal text-muted">{UNIT_SPACE}تومان</small>
                </span>
                <span
                  aria-hidden="true"
                  className={`w-9 h-9 rounded-full grid place-items-center transition-[transform,background,color] shrink-0 [&_svg]:w-3.5 [&_svg]:h-3.5 ${
                    isOpen ? 'rotate-180 bg-ink text-bg' : 'bg-bg-2'
                  }`}
                >
                  <IcoChevDown />
                </span>
              </button>

              {/* Unpaid and collapsed: Pay stays visible without opening the order. */}
              {!isOpen && order.status === 'pending' && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-[22px] pb-4 -mt-1">
                  <button
                    className={`${BTN_PRIMARY} ${BTN_SM} min-h-11 [&_svg]:w-[13px] [&_svg]:h-[13px]`}
                    onClick={() => void payOrder(order)}
                    disabled={payingId !== null}
                    aria-busy={payingId === order.id || undefined}
                  >
                    <IcoCard />
                    {payingId === order.id ? 'در حال انتقال به درگاه…' : 'پرداخت'}
                  </button>
                  {payError && payErrorFor === order.id && (
                    <p className="m-0 text-[13px] text-sale" role="alert">
                      {payError}
                    </p>
                  )}
                </div>
              )}

              {/* Body */}
              {isOpen && (
                <div id={bodyId} className="border-t border-rule p-6 max-sm:p-4 bg-surface-2">
                  <div className="grid grid-cols-[1fr_280px] gap-7 max-[1100px]:grid-cols-1">
                    {/* Items */}
                    <div>
                      <h2 className="font-heading text-[13px] m-0 mb-2.5 flex items-center gap-2 [&_svg]:w-[13px] [&_svg]:h-[13px]">
                        <IcoBag /> محصولات سفارش
                      </h2>
                      <div className="flex flex-col gap-2.5">
                        {order.items.map((item, i) => (
                          <div
                            key={i}
                            className="grid grid-cols-[54px_1fr_auto] max-sm:grid-cols-[54px_1fr] gap-x-3.5 gap-y-1.5 items-center p-3 px-3.5 bg-surface border border-rule rounded-sm"
                          >
                            <div className="w-[54px] h-[54px] rounded-sm bg-bg-2 grid place-items-center text-ink-2 relative shrink-0">
                              <span className="absolute -top-1.5 -end-1.5 min-w-5 h-5 rounded-sm bg-ink text-bg font-mono text-[12px] grid place-items-center px-[5px] border-2 border-surface">
                                {toFa(item.qty)}
                              </span>
                              {item.image ? (
                                <img
                                  src={imgUrl(item.image, 108, 108)}
                                  alt=""
                                  width={54}
                                  height={54}
                                  loading="lazy"
                                  decoding="async"
                                  className="w-[54px] h-[54px] rounded-sm object-cover"
                                />
                              ) : (
                                <svg
                                  viewBox="0 0 100 100"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.1"
                                  className="w-[38px] h-[38px]"
                                >
                                  {illusSvg(item.illus)}
                                </svg>
                              )}
                            </div>
                            <div className="flex flex-col gap-0.5 min-w-0">
                              <span className="font-heading text-[13px] font-semibold leading-[1.3]">
                                {item.name}
                              </span>
                              <span className="text-[12px] text-muted font-mono">
                                {item.variantLabel || 'قطعه‌ی جواهری'}
                              </span>
                              {order.status === 'delivered' && (
                                <a
                                  href={`/product/${item.productId}#reviews`}
                                  className="self-start inline-flex items-center gap-1 min-h-11 -my-2 text-[12.5px] text-copper-dark underline underline-offset-4 hover:text-plum [&_svg]:w-3 [&_svg]:h-3"
                                >
                                  <IcoStar /> ثبت نظر
                                </a>
                              )}
                            </div>
                            <span className="font-heading text-[13px] font-semibold whitespace-nowrap max-sm:col-start-2">
                              {formatToman(item.price)}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2 mt-3.5 flex-wrap">
                        {order.status === 'pending' && (
                          <button
                            className={`${BTN_PRIMARY} ${BTN_SM} min-h-11 [&_svg]:w-[13px] [&_svg]:h-[13px]`}
                            onClick={() => void payOrder(order)}
                            disabled={payingId !== null}
                            aria-busy={payingId === order.id || undefined}
                          >
                            <IcoCard />
                            {payingId === order.id ? 'در حال انتقال به درگاه…' : 'پرداخت'}
                          </button>
                        )}
                        <button
                          className={`${order.status === 'pending' ? BTN_MUTE : BTN_PRIMARY} ${BTN_SM} min-h-11 [&_svg]:w-[13px] [&_svg]:h-[13px] disabled:opacity-60 disabled:cursor-wait`}
                          onClick={() => void reorder(order)}
                          disabled={reorderingId !== null}
                          aria-busy={reorderingId === order.id || undefined}
                        >
                          <IcoReorder />
                          {reorderingId === order.id ? 'در حال افزودن به سبد…' : 'سفارش مجدد'}
                        </button>
                        {order.status === 'delivered' && (
                          <a href="/shipping#returns" className={`${BTN_MUTE} ${BTN_SM} min-h-11`}>
                            شرایط بازگشت کالا
                          </a>
                        )}
                      </div>
                      {reorderNote?.id === order.id && (
                        <p className="mt-2.5 mb-0 text-[13px] text-muted" role="status">
                          {reorderNote.text}
                        </p>
                      )}
                      {payError && payErrorFor === order.id && (
                        <p className="mt-2.5 mb-0 text-[13px] text-sale" role="alert">
                          {payError}
                        </p>
                      )}
                    </div>

                    {/* Timeline */}
                    <div>
                      <div className="bg-surface border border-rule rounded-sm p-[18px_20px]">
                        <h2 className="font-heading text-[13px] font-semibold m-0 mb-3 flex items-center gap-2 [&_svg]:w-[13px] [&_svg]:h-[13px] [&_svg]:text-copper">
                          <IcoTruck /> وضعیت ارسال
                        </h2>
                        {steps.map((step, i) => {
                          const isDone = i <= doneIdx
                          return (
                            <div
                              key={i}
                              className="grid grid-cols-[auto_1fr] gap-3.5 pb-3.5 relative last:pb-0"
                            >
                              <span
                                className={`w-[22px] h-[22px] rounded-full border-[1.5px] grid place-items-center shrink-0 z-[1] [&_svg]:w-[11px] [&_svg]:h-[11px] ${
                                  isDone
                                    ? 'bg-ok border-ok text-bg'
                                    : 'border-rule bg-bg text-muted'
                                }`}
                              >
                                {isDone && <IcoCheck />}
                              </span>
                              {i < steps.length - 1 && (
                                <span
                                  className={`absolute start-[11px] top-6 bottom-0 w-[1.5px] ${i < doneIdx ? 'bg-ok' : 'bg-rule'}`}
                                />
                              )}
                              <div>
                                <div
                                  className={`font-heading text-[13px] font-semibold leading-[1.2] ${isDone ? '' : 'text-muted font-normal'}`}
                                >
                                  {step}
                                  {isDone && <span className="sr-only"> (انجام شد)</span>}
                                </div>
                                {i === 0 && (
                                  <div className="text-[12px] text-muted mt-0.5">{order.date}</div>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                      {order.trackingCode && (
                        <div className="mt-2.5 px-3.5 py-[11px] bg-surface border border-rule rounded-sm flex items-center gap-2.5">
                          <span className="text-[13px] text-muted ">رهگیری</span>
                          <span
                            className="font-mono text-[13px] font-semibold flex-1"
                            dir="ltr"
                            style={{ textAlign: 'right' }}
                          >
                            {order.trackingCode}
                          </span>
                          <button
                            className="relative w-8 h-8 rounded-xs bg-bg-2 grid place-items-center text-ink-2 transition-colors hover:bg-ink hover:text-bg [&_svg]:w-3 [&_svg]:h-3 before:absolute before:-inset-1.5 before:content-['']"
                            aria-label="کپی کد رهگیری"
                            onClick={() => copyTracking(order)}
                          >
                            {copiedId === order.id ? <IcoCheck /> : <IcoCopy />}
                          </button>
                          <span role="status" className="text-[12px] text-ok whitespace-nowrap">
                            {copiedId === order.id ? 'کپی شد' : ''}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}

export default OrdersPane
