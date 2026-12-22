import { usePageMeta } from '../hooks/usePageMeta'
import { useState, useEffect, useMemo, useRef, type FC, type ChangeEvent } from 'react'
import { BTN_CLS } from '../components/ui/Button'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'
import { useUIStore } from '../store/uiStore'
import { HttpError } from '../api/client'
import {
  formatSlot,
  formatToman,
  isValidMobile,
  normalizeQuery,
  relativeDayLabel,
  toFa,
} from '../utils/format'
import { variantLabel } from '../utils/variant'
import { scrollBehavior } from '../utils/motion'
import {
  reconcilePendingPayment,
  rememberPendingPayment,
  unpaidPendingOrder,
} from '../utils/pendingPayment'
import { clearCheckoutDraft, readCheckoutDraft, saveCheckoutDraft } from '../utils/checkoutDraft'
import { SHIPPING, type ShippingId } from '../data/shipping'
import {
  STEP_LABELS,
  DEFAULT_ADDRESS_FORM,
  GIFT_WRAP_PRICE,
  ALL_PAYMENT_OPTS,
  type PaymentOption,
} from '../data/checkout'
import {
  getDeliverySlots,
  getCoupon,
  checkout,
  checkoutErrorMessage,
  type ApiDeliverySlot,
  type ApiCoupon,
  type ApiOrder,
} from '../api/order'
import { initiatePayment, getPaymentProviders, paymentErrorMessage } from '../api/payment'
import { createAddress, getLoyaltyBalance } from '../api/user'
import ReturningCustomer from '../components/checkout/ReturningCustomer'
import { getStoreSettings } from '../api/store'
import { batchProducts } from '../api/product'
import type { Address, CheckoutStep, CouponState, PaymentGateway, AddressForm } from '../types'
import Icon from '../components/icons/Icon'
import OrderSummary from '../components/checkout/OrderSummary'
import AddressStep, { type AddressMode } from '../components/checkout/AddressStep'
import { addressIssues, applyAddressField } from '../components/checkout/AddressFields'
import ShippingStep from '../components/checkout/ShippingStep'
import PaymentStep from '../components/checkout/PaymentStep'
import PromoFields from '../components/checkout/PromoFields'

const formFromAddress = (adr: Address): AddressForm => ({
  label: adr.label,
  name: adr.fullName,
  phone: adr.phone,
  province: adr.province,
  city: adr.city,
  street: adr.street,
  postal: adr.postalCode,
})

/** Each step past the first gets its own history entry (#step-2, #step-3), so the browser's
 *  Back button goes back a step. A same-page hash is what Astro's router leaves alone. */
const stepHash = (n: number) => (n > 0 ? `#step-${n + 1}` : '')
const stepFromHash = (hash: string): number => {
  const m = /^#step-([23])$/.exec(hash)
  return m ? Number(m[1]) - 1 : 0
}

const CheckoutPage: FC = () => {
  usePageMeta({ title: 'پرداخت و تکمیل سفارش', noIndex: true })
  const items = useCartStore((s) => s.items)
  const lineNotes = useCartStore((s) => s.lineNotes)
  const refreshLive = useCartStore((s) => s.refreshLive)
  const addresses = useAuthStore((s) => s.addresses)
  const fetchAddresses = useAuthStore((s) => s.fetchAddresses)
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  const profile = useAuthStore((s) => s.profile)
  const openLogin = useUIStore((s) => s.openLogin)

  const [step, setStep] = useState<CheckoutStep>(0)
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState('')
  // Guests fill in everything first and confirm their number only at Pay; once the code is
  // accepted the payment carries on by itself. Closing the modal instead cancels that.
  const [payAfterLogin, setPayAfterLogin] = useState(false)
  const isLoginOpen = useUIStore((s) => s.isLoginOpen)

  // A guest's form from before a reload (client:only, so storage is readable on first render).
  const [draft] = useState(() => (useAuthStore.getState().isLoggedIn ? null : readCheckoutDraft()))
  const [selectedAdr, setSelectedAdr] = useState<string | null>(null)
  const [addr, setAddr] = useState<AddressForm>(() => draft?.addr ?? DEFAULT_ADDRESS_FORM)
  const [addrMode, setAddrMode] = useState<AddressMode>('new')
  const [saveDefault, setSaveDefault] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')
  const updateAddress = useAuthStore((s) => s.updateAddress)
  // The default address is picked once; afterwards the shopper's choice stands.
  const autoPicked = useRef(false)
  const [orderNotes, setOrderNotes] = useState(() => draft?.orderNotes ?? '')

  const [deliveryOptions, setDeliveryOptions] = useState<ApiDeliverySlot[]>([])
  const [slotsLoaded, setSlotsLoaded] = useState(false)
  const [snappDayIdx, setSnappDayIdx] = useState(0)
  const [snappTimeIdx, setSnappTimeIdx] = useState(0)
  const [paymentOptions, setPaymentOptions] = useState<PaymentOption[]>([])
  const [gatewaysUnavailable, setGatewaysUnavailable] = useState(false)
  const [gateway, setGateway] = useState<PaymentGateway>('zarinpal')
  // The order created by the last Pay click, reused if only the gateway step failed.
  const placedOrder = useRef<{ id: string; key: string } | null>(null)
  // The address saved by a Pay click, reused by a retry while the form is unchanged, so a
  // failed checkout doesn't leave a new copy in the address book each time.
  const createdAddr = useRef<{ id: string; key: string } | null>(null)

  const [loyaltyBalance, setLoyaltyBalance] = useState(0)
  const [loyaltyPointValue, setLoyaltyPointValue] = useState(0)
  const [loyaltyPointsToUse, setLoyaltyPointsToUse] = useState(0)

  // Prices and stock were copied into the cart when each piece was added: check them again
  // now, so what is shown here is what the order will charge.
  useEffect(() => {
    const ids = [...new Set(useCartStore.getState().items.map((it) => it.id))]
    if (!ids.length) return
    batchProducts(ids)
      .then((rows) =>
        refreshLive(
          Object.fromEntries(
            rows.map((r) => [r.id, { price: parseFloat(r.price), stockCount: r.stock_count }]),
          ),
        ),
      )
      .catch(() => {})
  }, [refreshLive])

  useEffect(() => {
    getDeliverySlots()
      .then((days) => {
        setDeliveryOptions(days)
        // Start on the first day that still has a free slot (today's may all have passed).
        setSnappDayIdx(
          Math.max(
            0,
            days.findIndex((d) => d.slots.length > 0),
          ),
        )
        setSnappTimeIdx(0)
      })
      .catch(() => {})
      .finally(() => setSlotsLoaded(true))
    getPaymentProviders()
      .then((providers) => {
        const ids = new Set(providers.map((p) => p.id))
        const opts = ALL_PAYMENT_OPTS.filter((o) => ids.has(o.id))
        setPaymentOptions(opts)
        setGatewaysUnavailable(opts.length === 0)
        const preferred = opts.find((o) => o.id !== 'mock') ?? opts[0]
        if (preferred) setGateway(preferred.id)
      })
      .catch(() => setGatewaysUnavailable(true))
  }, [])

  // Until the address book arrives, the step can't tell "pick a saved address" from
  // "type a new one"; a placeholder avoids flashing the empty form first.
  const [addressesLoaded, setAddressesLoaded] = useState(false)
  useEffect(() => {
    if (!isLoggedIn) return
    fetchAddresses()
      .catch(() => {})
      .finally(() => setAddressesLoaded(true))
  }, [isLoggedIn, fetchAddresses])

  // Back from the bank without paying: say so, since the cart looks exactly as it did, and
  // offer to pay that order. Placing the same order again reuses it instead of adding a
  // second unpaid one.
  const [unpaidReturn, setUnpaidReturn] = useState(false)
  const [pendingOrder, setPendingOrder] = useState<ApiOrder | null>(null)
  useEffect(() => {
    if (!isLoggedIn) return
    reconcilePendingPayment()
      .then(async (outcome) => {
        setUnpaidReturn(outcome === 'unpaid')
        const pending = await unpaidPendingOrder()
        if (!pending) return
        setPendingOrder(pending.order)
        if (pending.key && !placedOrder.current) {
          placedOrder.current = { id: pending.order.id, key: pending.key }
        }
      })
      .catch(() => {})
  }, [isLoggedIn])

  useEffect(() => {
    if (!isLoggedIn) return
    getLoyaltyBalance()
      .then(setLoyaltyBalance)
      .catch(() => {})
    getStoreSettings()
      .then((s) => setLoyaltyPointValue(s.loyalty_point_value ?? 0))
      .catch(() => {})
  }, [isLoggedIn])

  useEffect(() => {
    if (addresses.length === 0 || autoPicked.current) return
    autoPicked.current = true
    const def = addresses.find((a) => a.isDefault) ?? addresses[0]
    setSelectedAdr(def.id)
    setAddr(formFromAddress(def))
    setAddrMode('saved')
  }, [addresses])

  // A new customer has no saved address: start the form from the sign-in profile.
  useEffect(() => {
    if (!profile || addresses.length > 0) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAddr((a) => ({
      ...a,
      name: a.name || profile.name || '',
      phone: a.phone || profile.phone || '',
    }))
  }, [profile, addresses.length])

  // Until the shopper picks one, the fastest method the address can use is selected
  // (SHIPPING is ordered fastest first); every method is پس‌کرایه, so it adds nothing to pay.
  const [shipping, setShipping] = useState<ShippingId | null>(() => draft?.shipping ?? null)

  // Keep a guest's form across reloads; signed-in shoppers have their address book.
  useEffect(() => {
    if (!isLoggedIn) saveCheckoutDraft({ addr, orderNotes, shipping })
  }, [isLoggedIn, addr, orderNotes, shipping])

  const [coupon, setCoupon] = useState('')
  const [couponState, setCouponState] = useState<CouponState>('idle')
  const [couponError, setCouponError] = useState('')
  const [appliedCode, setAppliedCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<ApiCoupon | null>(null)
  const giftWrap = useCartStore((s) => s.gift.wrap)
  const giftMessage = useCartStore((s) => s.gift.message)
  const setGift = useCartStore((s) => s.setGift)

  // Snapp Box serves Tehran city only, not the whole province (Damavand, Pakdasht…). The city
  // is free text, so compare it spelled the catalogue's way and without a leading «شهر».
  const isTehran = normalizeQuery(addr.city).replace(/^شهر\s*/, '') === 'تهران'
  // Snapp Box can't be booked without a delivery slot to send with the order.
  const availableShipping = SHIPPING.filter(
    (o) => (!o.teheranOnly || isTehran) && (o.id !== 'snapp_box' || deliveryOptions.length > 0),
  )
  // Derived, so a method the current address can't use (Snapp Box outside Tehran) drops out
  // however the address changed: typed, picked, or filled from the default.
  const shippingId = availableShipping.some((o) => o.id === shipping)
    ? shipping
    : (availableShipping[0]?.id ?? null)
  // Tehran without bookable slots: say why Snapp Box is missing instead of hiding it silently.
  const snappUnavailable = isTehran && slotsLoaded && deliveryOptions.length === 0
  const selectedShipping = SHIPPING.find((o) => o.id === shippingId)

  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0)
  // Recomputed from the current basket, so editing the cart (or a live re-price) moves the
  // discount with it instead of keeping the amount from when the code was applied.
  const couponDiscount = useMemo(() => {
    if (!appliedCoupon) return 0
    const value = Number(appliedCoupon.discount_value) || 0
    const cap = Number(appliedCoupon.max_discount) || Infinity
    const raw =
      appliedCoupon.discount_type === 'percentage'
        ? Math.min(Math.round((subtotal * value) / 100), cap)
        : value
    return Math.max(0, Math.min(raw, subtotal))
  }, [appliedCoupon, subtotal])

  // The basket fell below the code's minimum: drop it and say why (the code stays typed in,
  // ready to apply again).
  useEffect(() => {
    if (!appliedCoupon) return
    const min = Number(appliedCoupon.min_order_amount)
    if (!(min > 0) || subtotal >= min) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAppliedCoupon(null)
    setAppliedCode('')
    setCouponError(`کد تخفیف حذف شد، چون جمع سبد خرید کمتر از ${formatToman(min)} است.`)
    setCouponState('error')
  }, [appliedCoupon, subtotal])

  const soldOutLines = items.filter((it) => lineNotes[it.key]?.soldOut)
  // Shipping is پس‌کرایه (paid to the courier), so it is not part of what's paid here.
  const beforePoints = Math.max(0, subtotal + (giftWrap ? GIFT_WRAP_PRICE : 0) - couponDiscount)
  // Points can cover what is left to pay, never more; derived so a later coupon re-clamps them.
  const loyaltyMaxPoints =
    loyaltyPointValue > 0
      ? Math.min(loyaltyBalance, Math.floor(beforePoints / loyaltyPointValue))
      : 0
  const pointsUsed = Math.min(loyaltyPointsToUse, loyaltyMaxPoints)
  const loyaltyDiscount = pointsUsed * loyaltyPointValue
  const total = Math.max(0, beforePoints - loyaltyDiscount)

  const addrIssues = addressIssues(addr)
  const addrValid = addrIssues.length === 0
  // Snapp Box needs a real slot on the picked day to be sent with the order.
  const snappSlot = deliveryOptions[snappDayIdx]?.slots[snappTimeIdx]
  const shippingValid = shippingId !== null && (shippingId !== 'snapp_box' || Boolean(snappSlot))

  const snappDate = relativeDayLabel(deliveryOptions[snappDayIdx]?.date ?? '')
  const snappTime = formatSlot(snappSlot?.label ?? '')

  const selectSnappDay = (i: number) => {
    setSnappDayIdx(i)
    // The slot list belongs to the day: a kept index could point at another or no slot.
    setSnappTimeIdx(0)
  }

  // The furthest step the current answers allow (a Back/Forward entry may point past it).
  const reachableStep = (n: number): CheckoutStep =>
    (n >= 2 && addrValid && shippingValid ? 2 : n >= 1 && addrValid ? 1 : 0) as CheckoutStep

  const goStep = (n: CheckoutStep) => {
    if (n === step) return
    // Going back over entries this page pushed: let the browser walk back, so Back/Forward
    // stay in step with the buttons. popstate below sets the step.
    if (n < step && window.location.hash === stepHash(step)) {
      window.history.go(n - step)
      return
    }
    setStep(n)
    window.scrollTo({ top: 0, behavior: scrollBehavior() })
    if (n > step) {
      void import('astro:transitions/client')
        .then(({ navigate }) => navigate(stepHash(n)))
        .catch(() => {})
    }
  }

  // A reload (or a return from another page) starts at the first step: drop a stale marker.
  useEffect(() => {
    if (stepFromHash(window.location.hash) > 0) {
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname + window.location.search,
      )
    }
  }, [])

  const reachableRef = useRef(reachableStep)
  useEffect(() => {
    reachableRef.current = reachableStep
  })
  useEffect(() => {
    const onPop = () => {
      setStep(reachableRef.current(stepFromHash(window.location.hash)))
      // After the router has restored its saved scroll position.
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // A new step announces itself: focus moves to its heading instead of staying on a button
  // that no longer exists.
  const stepPane = useRef<HTMLDivElement>(null)
  const firstStep = useRef(true)
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false
      return
    }
    const heading = stepPane.current?.querySelector<HTMLElement>('h2')
    if (!heading) return
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
  }, [step])

  const selectSavedAddr = (adr: Address) => {
    setSelectedAdr(adr.id)
    setAddr(formFromAddress(adr))
    setAddrMode('saved')
    setEditError('')
  }

  const editSavedAddr = (adr: Address) => {
    selectSavedAddr(adr)
    setAddrMode('edit')
  }

  const addNewAddr = () => {
    setSelectedAdr(null)
    setAddr({ ...DEFAULT_ADDRESS_FORM, name: profile?.name ?? '', phone: profile?.phone ?? '' })
    setAddrMode('new')
    setEditError('')
  }

  // Back to the address book: the last picked address, else the default.
  const cancelAddrForm = () => {
    const back =
      addresses.find((a) => a.id === selectedAdr) ??
      addresses.find((a) => a.isDefault) ??
      addresses[0]
    if (back) selectSavedAddr(back)
  }

  const saveEditedAddr = async () => {
    if (!selectedAdr || !addrValid) return
    setSavingEdit(true)
    setEditError('')
    try {
      await updateAddress(selectedAdr, {
        label: addr.label,
        fullName: addr.name,
        phone: addr.phone,
        province: addr.province,
        city: addr.city.trim(),
        street: addr.street,
        postalCode: addr.postal,
      })
      setAddrMode('saved')
      goStep(1)
    } catch {
      setEditError('آدرس ذخیره نشد. دوباره تلاش کنید.')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleAddrChange = (field: keyof AddressForm, value: string) => {
    setAddr((prev) => applyAddressField(prev, field, value))
  }

  const handleApplyCoupon = async () => {
    const code = coupon.trim().toUpperCase()
    if (!code) return
    setCouponState('loading')
    setCouponError('')
    try {
      const data = await getCoupon(code)
      const min = Number(data.min_order_amount)
      if (min > 0 && subtotal < min) {
        setCouponError(`حداقل مبلغ سفارش برای این کد ${formatToman(min)} است`)
        setCouponState('error')
        return
      }
      // The amount is derived from the basket (couponDiscount), not frozen here.
      setAppliedCoupon(data)
      setAppliedCode(code)
      setCouponState('applied')
    } catch (err) {
      // Only a 4xx answer says the code itself is wrong; a timeout or a 5xx says nothing
      // about it, so don't tell the shopper a valid code is invalid.
      const rejected =
        err instanceof HttpError &&
        err.status >= 400 &&
        err.status < 500 &&
        err.status !== 401 &&
        err.status !== 429
      // Codes are checked against the signed-in customer, so a guest gets 401.
      const signedOut = err instanceof HttpError && err.status === 401
      setCouponError(
        rejected
          ? 'این کد نامعتبر است یا اعتبارش تمام شده است.'
          : signedOut
            ? 'برای استفاده از کد تخفیف، اول وارد حساب خود شوید.'
            : 'بررسی کد انجام نشد. دوباره تلاش کنید.',
      )
      setCouponState('error')
    }
  }

  const handleRemoveCoupon = () => {
    setCoupon('')
    setAppliedCode('')
    setAppliedCoupon(null)
    setCouponError('')
    setCouponState('idle')
  }

  const handleCouponChange = (e: ChangeEvent<HTMLInputElement>) => {
    setCoupon(e.target.value.toUpperCase())
    if (couponState === 'error') setCouponState('idle')
  }

  // Back from the gateway via the browser's back button restores this page from the
  // back/forward cache with the Pay button still busy.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setPaying(false)
    }
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [])

  const placeOrder = async (shippingMethod: ShippingId): Promise<string> => {
    const key = JSON.stringify([
      items.map((it) => [it.key, it.qty]),
      shippingMethod,
      snappDayIdx,
      snappTimeIdx,
      appliedCode,
      orderNotes,
      giftWrap,
      giftMessage,
      pointsUsed,
      selectedAdr,
      addr,
    ])
    if (placedOrder.current?.key === key) return placedOrder.current.id

    let addressId: string
    if (selectedAdr && addresses.some((a) => a.id === selectedAdr)) {
      addressId = selectedAdr
    } else if (createdAddr.current?.key === JSON.stringify(addr)) {
      addressId = createdAddr.current.id
    } else {
      const savedAddr = await createAddress({
        title: addr.label || 'آدرس سفارش',
        full_address: addr.street,
        city: addr.city.trim(),
        province: addr.province,
        postal_code: addr.postal,
        is_default: saveDefault || addresses.length === 0,
        recipient_name: addr.name,
        recipient_phone: addr.phone,
      })
      addressId = savedAddr.id
      createdAddr.current = { id: savedAddr.id, key: JSON.stringify(addr) }
      // Keep the account's address book current (the cap of five counts this one). Mark
      // auto-pick as done first: otherwise the refreshed list would switch the form to
      // saved mode mid-payment and change the retry key, placing a second order.
      autoPicked.current = true
      void fetchAddresses().catch(() => {})
    }

    const order = await checkout({
      shipping_address_id: addressId,
      shipping_method: shippingMethod,
      ...(shippingMethod === 'snapp_box' && {
        delivery_date: deliveryOptions[snappDayIdx]?.date ?? '',
        delivery_slot: deliveryOptions[snappDayIdx]?.slots[snappTimeIdx]?.label ?? '',
      }),
      coupon_code: appliedCode || undefined,
      notes: orderNotes.trim() || undefined,
      gift_wrap: giftWrap || undefined,
      gift_message: giftWrap && giftMessage.trim() ? giftMessage.trim() : undefined,
      items: items.map((item) => ({
        product_id: item.id,
        quantity: item.qty,
        variant_id: item.variant?.id,
        variant_label: variantLabel(item.variant) || undefined,
      })),
      loyalty_points_to_use: pointsUsed > 0 ? pointsUsed : undefined,
    })
    placedOrder.current = { id: order.id, key }
    return order.id
  }

  // Signed in from this page (not before it opened): say what changed in the form.
  const [signedInHere, setSignedInHere] = useState(false)
  const wasLoggedIn = useRef(isLoggedIn)
  useEffect(() => {
    if (isLoggedIn && !wasLoggedIn.current) setSignedInHere(true)
    wasLoggedIn.current = isLoggedIn
  }, [isLoggedIn])

  /** From the returning-customer card or the hint under the phone field. */
  const signInFromCard = (phone?: string) =>
    openLogin('پس از ورود، آدرس‌های ذخیره‌شده‌ی شما اینجا می‌آید.', phone, !!phone)

  const handleSessionEnded = () => {
    // The session ended while paying: sign in again; the form keeps its values.
    setPayAfterLogin(true)
    openLogin('برای ثبت سفارش دوباره وارد شوید.', addr.phone)
    setPayError('از حساب خارج شده‌اید. پس از ورود دوباره، فرایند پرداخت خودکار ادامه پیدا می‌کند.')
  }

  // The Pay button disables only after a re-render, so two quick clicks could
  // both start a payment (and save the typed address twice). One run at a time.
  const payLock = useRef(false)
  const handlePay = async () => {
    if (payLock.current) return
    payLock.current = true
    try {
      await payOnce()
    } finally {
      payLock.current = false
    }
  }

  const payOnce = async () => {
    if (!shippingId || !shippingValid || gatewaysUnavailable || soldOutLines.length > 0) return
    if (!isLoggedIn) {
      // The address typed here is the one to use, not the account's default.
      autoPicked.current = true
      setPayAfterLogin(true)
      openLogin(
        'برای ثبت سفارش، شماره‌ی موبایل خود را با کد پیامکی تأیید کنید.',
        addr.phone,
        isValidMobile(addr.phone),
      )
      return
    }
    setPaying(true)
    setPayError('')

    let orderId: string
    try {
      orderId = await placeOrder(shippingId)
    } catch (err) {
      if (err instanceof HttpError && err.status === 401) handleSessionEnded()
      else setPayError(checkoutErrorMessage(err))
      setPaying(false)
      return
    }
    await startPayment(orderId)
  }

  const startPayment = async (orderId: string) => {
    try {
      const payment = await initiatePayment({ order_id: orderId, provider: gateway })
      rememberPendingPayment(
        orderId,
        items.map((it) => it.key),
        placedOrder.current?.id === orderId ? placedOrder.current.key : undefined,
      )
      clearCheckoutDraft()
      // Stays busy while the browser leaves for the gateway.
      window.location.href = payment.redirect_url
    } catch (err) {
      if (err instanceof HttpError && err.status === 401) handleSessionEnded()
      else setPayError(paymentErrorMessage(err))
      if (err instanceof HttpError && err.status === 409) {
        if (placedOrder.current?.id === orderId) placedOrder.current = null
        setPendingOrder(null)
      }
      setPaying(false)
    }
  }

  const payPendingOrder = async () => {
    if (!pendingOrder || gatewaysUnavailable) return
    setPaying(true)
    setPayError('')
    await startPayment(pendingOrder.id)
  }

  useEffect(() => {
    if (!payAfterLogin) return
    if (isLoggedIn) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPayAfterLogin(false)
      void handlePay()
    } else if (!isLoginOpen) {
      setPayAfterLogin(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payAfterLogin, isLoggedIn, isLoginOpen])

  const promoFields = (
    <PromoFields
      couponState={couponState}
      couponError={couponError}
      appliedCode={appliedCode}
      appliedCoupon={appliedCoupon}
      coupon={coupon}
      loyaltyBalance={loyaltyBalance}
      loyaltyPointValue={loyaltyPointValue}
      loyaltyPointsToUse={pointsUsed}
      loyaltyMaxPoints={loyaltyMaxPoints}
      loyaltyDiscount={loyaltyDiscount}
      onLoyaltyPointsChange={setLoyaltyPointsToUse}
      onCouponChange={handleCouponChange}
      onApplyCoupon={handleApplyCoupon}
      onRemoveCoupon={handleRemoveCoupon}
    />
  )

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3.5 text-center py-24 px-[var(--pad)] text-muted">
        <Icon name="bag" size={40} strokeWidth={1.5} />
        <h1 className="t-h1 text-ink m-0">سبد خرید شما خالی است</h1>
        <p className="text-sm max-w-[30ch] m-0">محصولی به سبد اضافه کنید تا بتوانید سفارش دهید.</p>
        <a href="/category/new" className={BTN_CLS}>
          دیدن تازه‌ترین مدل‌ها
        </a>
      </div>
    )
  }

  return (
    <div className="pb-20">
      <div className="max-w-[1480px] mx-auto px-[clamp(20px,4vw,56px)]">
        <div className="flex justify-between items-end gap-8 flex-wrap pt-9 pb-2">
          <h1 className="t-h1 m-0">تکمیل سفارش</h1>
          <div className="flex items-center gap-3 text-[13px] text-muted max-[1100px]:hidden [font-variant-numeric:tabular-nums]">
            <span>{toFa(items.reduce((n, it) => n + it.qty, 0))} قطعه</span>
            <span className="w-[5px] h-[5px] rounded-full bg-copper inline-block" />
            <span>{formatToman(total)}</span>
          </div>
        </div>

        {/* Phones: the summary sits below the form, so keep the basket one tap away. */}
        <details className="group min-[1100px]:hidden mt-4 rounded-[var(--radius)] border border-rule bg-surface">
          <summary className="flex items-center justify-between gap-3 min-h-12 px-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-[14px]">
            <span className="flex items-center gap-2 text-ink">
              <Icon name="bag" size={16} />
              {toFa(items.reduce((n, it) => n + it.qty, 0))} قطعه
            </span>
            <span className="flex items-center gap-2 font-medium text-ink [font-variant-numeric:tabular-nums]">
              {formatToman(total)}
              <Icon
                name="chevron-down"
                size={14}
                className="text-muted transition-transform duration-[var(--dur-fast)] group-open:rotate-180"
              />
            </span>
          </summary>
          <ul className="m-0 p-0 list-none border-t border-rule">
            {items.map((it) => (
              <li
                key={it.key}
                className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13.5px]"
              >
                <span className="text-ink min-w-0 truncate">
                  {it.fa} <span className="text-muted">× {toFa(it.qty)}</span>
                  {variantLabel(it.variant) && (
                    <span className="block text-[12px] text-muted truncate">
                      {variantLabel(it.variant)}
                    </span>
                  )}
                </span>
                <span className="text-ink-2 shrink-0 [font-variant-numeric:tabular-nums]">
                  {formatToman(it.price * it.qty)}
                </span>
              </li>
            ))}
          </ul>
        </details>

        {unpaidReturn && (
          <div
            className="mt-4 flex flex-col gap-3 rounded-[var(--radius)] border border-copper/30 bg-copper/[.06] px-4 py-3 text-[14px] leading-[1.8] text-ink-2"
            role="status"
          >
            <p className="m-0 flex items-start gap-2.5">
              <Icon name="refresh" size={16} className="text-copper-dark shrink-0 mt-1" />
              {pendingOrder
                ? `پرداخت سفارش ${pendingOrder.order_number ? `#${toFa(pendingOrder.order_number)} ` : ''}(${formatToman(Number(pendingOrder.total_amount))}) تأیید نشد. می‌توانید همین سفارش را پرداخت کنید. اگر تغییری بدهید، سفارش جدیدی ثبت می‌شود.`
                : 'پرداخت قبلی شما تأیید نشد. سبد خرید شما تغییری نکرده است و می‌توانید دوباره پرداخت کنید.'}
            </p>
            {pendingOrder && (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className={`${BTN_CLS} justify-center max-sm:w-full`}
                  onClick={payPendingOrder}
                  disabled={paying || gatewaysUnavailable}
                  aria-busy={paying || undefined}
                >
                  {paying ? 'در حال انتقال به درگاه…' : 'پرداخت همین سفارش'}
                </button>
                {payError && step !== 2 && (
                  <span className="text-[13px] text-sale" role="alert">
                    {payError}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {soldOutLines.length > 0 && (
          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] border border-sale/30 bg-sale/[.06] px-4 py-3 text-[14px] leading-[1.8] text-ink-2"
            role="alert"
          >
            <p className="m-0 flex items-start gap-2.5 min-w-0">
              <Icon name="info" size={16} className="text-sale shrink-0 mt-1" />
              {`${soldOutLines.map((it) => `«${it.fa}»`).join('، ')} دیگر موجود نیست. برای ثبت سفارش، آن را از سبد حذف کنید.`}
            </p>
            <button
              type="button"
              className="min-h-11 px-4 rounded-full border border-ink text-[13.5px] font-medium text-ink hover:bg-ink hover:text-bg transition-colors duration-[var(--dur-fast)]"
              onClick={() => useCartStore.getState().openCart()}
            >
              ویرایش سبد
            </button>
          </div>
        )}

        {/* Numbered segments: the current step is filled, done steps show a tick and stay
            clickable, later steps are outlined. Reads at a glance, unlike a thin underline.
            Under 480px the circles go, so the three names fit without being cut off. */}
        <nav aria-label="مراحل خرید" className="my-7">
          <ol className="m-0 p-0 list-none grid grid-cols-3 gap-2 max-[640px]:gap-1.5">
            {STEP_LABELS.map(({ name }, i) => {
              const isActive = i === step
              const isDone = i < step
              const label = (
                <>
                  <span
                    className={`w-7 h-7 max-[480px]:hidden shrink-0 rounded-full grid place-items-center text-[13px] [font-feature-settings:'tnum'] ${
                      isActive
                        ? 'bg-bg text-plum'
                        : isDone
                          ? 'bg-ok text-bg'
                          : 'ring-1 ring-inset ring-ink/40 text-ink-2'
                    }`}
                  >
                    {isDone ? <Icon name="check" size={14} strokeWidth={2.6} /> : toFa(i + 1)}
                  </span>
                  <span className="truncate">{name}</span>
                </>
              )
              const cls = `w-full inline-flex items-center max-[480px]:justify-center gap-2.5 max-[640px]:gap-1.5 min-h-12 px-4 max-[640px]:px-2.5 max-[480px]:px-1.5 rounded-[var(--radius)] text-[14.5px] max-[640px]:text-[13px] transition-colors duration-[var(--dur-fast)] ${
                isActive
                  ? 'bg-plum text-bg font-semibold'
                  : isDone
                    ? 'bg-surface ring-1 ring-inset ring-rule text-ink hover:ring-ink cursor-pointer'
                    : 'bg-bg-2 text-ink-2'
              }`
              return (
                <li key={i} aria-current={isActive ? 'step' : undefined} className="min-w-0">
                  {isDone ? (
                    <button type="button" className={cls} onClick={() => goStep(i as CheckoutStep)}>
                      {label}
                    </button>
                  ) : (
                    <span className={cls}>{label}</span>
                  )}
                </li>
              )
            })}
          </ol>
        </nav>

        <div className="grid grid-cols-[1fr_380px] max-[1100px]:grid-cols-1 gap-6 items-start">
          <div className="min-w-0" ref={stepPane}>
            {step === 0 && !isLoggedIn && (
              <>
                <ReturningCustomer onSignIn={signInFromCard} />
                <p className="flex items-center gap-3.5 my-5 text-[13px] text-muted before:flex-1 before:h-px before:bg-rule after:flex-1 after:h-px after:bg-rule">
                  اولین خرید است؟ بدون ثبت‌نام ادامه دهید
                </p>
              </>
            )}
            {step === 0 && isLoggedIn && signedInHere && addressesLoaded && (
              <p
                role="status"
                className="m-0 mb-3 flex items-center gap-2.5 rounded-[var(--radius)] bg-ok/10 px-4 py-3 text-[13.5px] leading-[1.8] text-ink"
              >
                <Icon name="check" size={18} strokeWidth={2.2} className="text-ok shrink-0" />
                {profile?.firstName ? `${profile.firstName}، خوش برگشتید. ` : 'وارد شدید. '}
                {addresses.length > 0
                  ? 'آدرس پیش‌فرض شما انتخاب شد.'
                  : 'آدرس را یک بار وارد کنید؛ برای خریدهای بعد ذخیره می‌شود.'}
              </p>
            )}
            {step === 0 && isLoggedIn && !addressesLoaded && (
              <section
                className="bg-surface rounded-[var(--radius)] border border-rule px-9 pt-9 pb-8 max-[640px]:px-5 max-[640px]:py-6 animate-pulse"
                role="status"
                aria-label="در حال بارگذاری آدرس‌ها"
              >
                <div className="h-7 w-40 rounded-xs bg-plate mb-7" />
                <div className="grid grid-cols-2 gap-2.5 max-[640px]:grid-cols-1">
                  <div className="h-28 rounded-sm bg-plate" />
                  <div className="h-28 rounded-sm bg-plate" />
                </div>
              </section>
            )}
            {step === 0 && (!isLoggedIn || addressesLoaded) && (
              <AddressStep
                mode={addrMode}
                addr={addr}
                savedAddresses={addresses}
                selectedAdr={selectedAdr}
                orderNotes={orderNotes}
                issues={addrIssues}
                canSaveLabel={isLoggedIn}
                saveDefault={saveDefault}
                savingEdit={savingEdit}
                editError={editError}
                onSelectSaved={selectSavedAddr}
                onEditSaved={editSavedAddr}
                onAddNew={addNewAddr}
                onCancelForm={cancelAddrForm}
                onFieldChange={handleAddrChange}
                onSaveDefaultChange={setSaveDefault}
                onNotesChange={setOrderNotes}
                onSaveEdit={saveEditedAddr}
                onNext={() => addrValid && goStep(1)}
                onSignIn={isLoggedIn ? undefined : signInFromCard}
              />
            )}
            {step === 1 && (
              <ShippingStep
                availableShipping={availableShipping}
                shipping={shippingId}
                snappDayIdx={snappDayIdx}
                snappTimeIdx={snappTimeIdx}
                giftWrap={giftWrap}
                giftMessage={giftMessage}
                deliveryOptions={deliveryOptions}
                snappUnavailable={snappUnavailable}
                onSelectShipping={setShipping}
                onSnappDayChange={selectSnappDay}
                onSnappTimeChange={setSnappTimeIdx}
                onGiftWrapToggle={() => setGift({ wrap: !giftWrap })}
                onGiftMessageChange={(message) => setGift({ message })}
                shippingValid={shippingValid}
                onBack={() => goStep(0)}
                onNext={() => shippingValid && goStep(2)}
              />
            )}
            {step === 2 && (
              <PaymentStep
                gateway={gateway}
                availableOptions={paymentOptions}
                gatewaysUnavailable={gatewaysUnavailable}
                blockedReason={
                  soldOutLines.length > 0
                    ? `${soldOutLines.map((it) => `«${it.fa}»`).join('، ')} دیگر موجود نیست. برای ادامه، موارد ناموجود را از سبد حذف کنید.`
                    : !shippingValid
                      ? 'بازه تحویل با اسنپ‌باکس را انتخاب کنید.'
                      : undefined
                }
                needsLogin={!isLoggedIn}
                total={total}
                paying={paying}
                payError={payError}
                promo={promoFields}
                onSelectGateway={setGateway}
                onBack={() => goStep(1)}
                onPay={handlePay}
              />
            )}
          </div>

          <OrderSummary
            items={items}
            step={step}
            subtotal={subtotal}
            selectedShipping={selectedShipping}
            snappDate={snappDate}
            snappTime={snappTime}
            giftWrap={giftWrap}
            couponDiscount={couponDiscount}
            loyaltyDiscount={loyaltyDiscount}
            total={total}
            addrName={addr.name}
            addrCity={addr.city}
            addrProvince={addr.province}
            addrStreet={addr.street}
            promo={promoFields}
            onGoStep={goStep}
          />
        </div>
      </div>
    </div>
  )
}

export default CheckoutPage
