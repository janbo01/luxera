import { usePageMeta } from '../hooks/usePageMeta'
import { useState, useEffect, useRef, type FC, type ChangeEvent } from 'react'
import { BTN_CLS } from '../components/ui/Button'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'
import { useUIStore } from '../store/uiStore'
import { HttpError } from '../api/client'
import { formatSlot, formatToman, relativeDayLabel, toFa, toLatinDigits } from '../utils/format'
import { variantLabel } from '../utils/variant'
import { reconcilePendingPayment, rememberPendingPayment } from '../utils/pendingPayment'
import { FREE_SHIPPING_THRESHOLD, SHIPPING, shippingPrice, type ShippingId } from '../data/shipping'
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
  type ApiDeliverySlot,
  type ApiCoupon,
} from '../api/order'
import { initiatePayment, getPaymentProviders, paymentErrorMessage } from '../api/payment'
import { createAddress, getLoyaltyBalance } from '../api/user'
import { getStoreSettings } from '../api/store'
import type { Address, CheckoutStep, CouponState, PaymentGateway, AddressForm } from '../types'
import Icon from '../components/icons/Icon'
import OrderSummary from '../components/checkout/OrderSummary'
import AddressStep, { type AddressMode } from '../components/checkout/AddressStep'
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

const CheckoutPage: FC = () => {
  usePageMeta({ title: 'پرداخت و تکمیل سفارش' })
  const items = useCartStore((s) => s.items)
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

  const [selectedAdr, setSelectedAdr] = useState<string | null>(null)
  const [addr, setAddr] = useState<AddressForm>(DEFAULT_ADDRESS_FORM)
  const [addrMode, setAddrMode] = useState<AddressMode>('new')
  const [saveDefault, setSaveDefault] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')
  const updateAddress = useAuthStore((s) => s.updateAddress)
  // The default address is picked once; afterwards the shopper's choice stands.
  const autoPicked = useRef(false)
  const [orderNotes, setOrderNotes] = useState('')

  const [deliveryOptions, setDeliveryOptions] = useState<ApiDeliverySlot[]>([])
  const [paymentOptions, setPaymentOptions] = useState<PaymentOption[]>([])
  const [gatewaysUnavailable, setGatewaysUnavailable] = useState(false)
  const [gateway, setGateway] = useState<PaymentGateway>('zarinpal')
  // The order created by the last Pay click, reused if only the gateway step failed.
  const placedOrder = useRef<{ id: string; key: string } | null>(null)

  const [loyaltyBalance, setLoyaltyBalance] = useState(0)
  const [loyaltyPointValue, setLoyaltyPointValue] = useState(0)
  const [loyaltyPointsToUse, setLoyaltyPointsToUse] = useState(0)

  useEffect(() => {
    getDeliverySlots()
      .then(setDeliveryOptions)
      .catch(() => {})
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

  // Back from the bank without paying: say so, since the cart looks exactly as it did.
  const [unpaidReturn, setUnpaidReturn] = useState(false)
  useEffect(() => {
    if (!isLoggedIn) return
    reconcilePendingPayment()
      .then((outcome) => setUnpaidReturn(outcome === 'unpaid'))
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

  // Nothing is pre-selected: the price of a method only counts once the shopper sees it.
  const [shipping, setShipping] = useState<ShippingId | null>(null)
  const [snappDayIdx, setSnappDayIdx] = useState(0)
  const [snappTimeIdx, setSnappTimeIdx] = useState(0)

  const [coupon, setCoupon] = useState('')
  const [couponState, setCouponState] = useState<CouponState>('idle')
  const [couponError, setCouponError] = useState('')
  const [couponDiscount, setCouponDiscount] = useState(0)
  const [appliedCode, setAppliedCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<ApiCoupon | null>(null)
  const giftWrap = useCartStore((s) => s.gift.wrap)
  const giftMessage = useCartStore((s) => s.gift.message)
  const setGift = useCartStore((s) => s.setGift)

  const isTehran = addr.city.trim() === 'تهران' || addr.province === 'تهران'
  // Snapp Box can't be booked without a delivery slot to send with the order.
  const availableShipping = SHIPPING.filter(
    (o) => (!o.teheranOnly || isTehran) && (o.id !== 'snapp_box' || deliveryOptions.length > 0),
  )
  // Derived, so a method the current address can't use (Snapp Box outside Tehran) drops out
  // however the address changed: typed, picked, or filled from the default.
  const shippingId = availableShipping.some((o) => o.id === shipping) ? shipping : null
  const selectedShipping = SHIPPING.find((o) => o.id === shippingId)

  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0)
  const shippingCost = shippingPrice(shippingId, subtotal)
  const loyaltyDiscount = loyaltyPointsToUse * loyaltyPointValue
  const total =
    subtotal + shippingCost + (giftWrap ? GIFT_WRAP_PRICE : 0) - couponDiscount - loyaltyDiscount

  const addrMissing = [
    !addr.name.trim() && 'نام و نام خانوادگی',
    !addr.phone.trim() && 'شماره‌ی موبایل',
    !addr.province && 'استان',
    !addr.city.trim() && 'شهر',
    !addr.street.trim() && 'آدرسِ دقیق',
    !/^\d{10}$/.test(toLatinDigits(addr.postal)) && 'کد پستیِ ۱۰ رقمی',
  ].filter((x): x is string => Boolean(x))
  const addrValid = addrMissing.length === 0
  const shippingValid = shippingId !== null

  const snappDate = relativeDayLabel(deliveryOptions[snappDayIdx]?.date ?? '')
  const snappTime = formatSlot(deliveryOptions[snappDayIdx]?.slots[snappTimeIdx]?.label ?? '')

  const goStep = (n: CheckoutStep) => {
    setStep(n)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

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
        city: addr.city,
        street: addr.street,
        postalCode: addr.postal,
      })
      setAddrMode('saved')
      goStep(1)
    } catch {
      setEditError('ذخیره‌ی آدرس انجام نشد. دوباره تلاش کنید.')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleAddrChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name } = e.target
    const value =
      name === 'postal'
        ? toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 10)
        : e.target.value
    setAddr((prev) => {
      const next = { ...prev, [name]: value }
      if (name === 'province') next.city = ''
      return next
    })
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
        setCouponError(`حداقل مبلغ سفارش برای این کد ${min.toLocaleString('fa-IR')} تومان است`)
        setCouponState('error')
        return
      }
      const discount =
        data.discount_type === 'percentage'
          ? Math.round((subtotal * Number(data.discount_value)) / 100)
          : Number(data.discount_value)
      setAppliedCoupon(data)
      setCouponDiscount(discount)
      setAppliedCode(code)
      setCouponState('applied')
    } catch {
      setCouponError('این کد معتبر نیست یا منقضی شده')
      setCouponState('error')
    }
  }

  const handleRemoveCoupon = () => {
    setCoupon('')
    setAppliedCode('')
    setAppliedCoupon(null)
    setCouponDiscount(0)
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
      loyaltyPointsToUse,
      selectedAdr,
      addr,
    ])
    if (placedOrder.current?.key === key) return placedOrder.current.id

    let addressId: string
    if (selectedAdr && addresses.some((a) => a.id === selectedAdr)) {
      addressId = selectedAdr
    } else {
      const savedAddr = await createAddress({
        title: addr.label || 'آدرس سفارش',
        full_address: addr.street,
        city: addr.city,
        province: addr.province,
        postal_code: addr.postal,
        is_default: saveDefault || addresses.length === 0,
        recipient_name: addr.name,
        recipient_phone: addr.phone,
      })
      addressId = savedAddr.id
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
      loyalty_points_to_use: loyaltyPointsToUse > 0 ? loyaltyPointsToUse : undefined,
    })
    placedOrder.current = { id: order.id, key }
    return order.id
  }

  const handleSessionEnded = () => {
    // The session ended while paying: sign in again; the form keeps its values.
    setPayAfterLogin(true)
    openLogin('برای ثبت سفارش دوباره وارد شوید.', addr.phone)
    setPayError('نشست شما به پایان رسید. پس از ورود، پرداخت خودکار ادامه پیدا می‌کند.')
  }

  const handlePay = async () => {
    if (!shippingId || gatewaysUnavailable) return
    if (!isLoggedIn) {
      // The address typed here is the one to use, not the account's default.
      autoPicked.current = true
      setPayAfterLogin(true)
      openLogin('برای ثبت سفارش، شماره‌ی موبایل خود را با کد پیامکی تأیید کنید.', addr.phone)
      return
    }
    setPaying(true)
    setPayError('')

    let orderId: string
    try {
      orderId = await placeOrder(shippingId)
    } catch (err) {
      if (err instanceof HttpError && err.status === 401) handleSessionEnded()
      else
        setPayError(err instanceof Error ? err.message : 'ثبت سفارش انجام نشد. دوباره تلاش کنید.')
      setPaying(false)
      return
    }

    try {
      const payment = await initiatePayment({ order_id: orderId, provider: gateway })
      rememberPendingPayment(
        orderId,
        items.map((it) => it.key),
      )
      // Stays busy while the browser leaves for the gateway.
      window.location.href = payment.redirect_url
    } catch (err) {
      if (err instanceof HttpError && err.status === 401) handleSessionEnded()
      else setPayError(paymentErrorMessage(err))
      if (err instanceof HttpError && err.status === 409) placedOrder.current = null
      setPaying(false)
    }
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
      loyaltyPointsToUse={loyaltyPointsToUse}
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
        <h1 className="font-heading font-bold text-[24px] text-ink m-0">سبد خرید شما خالی است</h1>
        <p className="text-sm max-w-[30ch] m-0">محصولی به سبد اضافه کنید تا بتوانید سفارش دهید.</p>
        <a href="/" className={BTN_CLS}>
          بازگشت به فروشگاه
        </a>
      </div>
    )
  }

  return (
    <div className="pb-20">
      <div className="max-w-[1480px] mx-auto px-[clamp(20px,4vw,56px)]">
        <div className="flex justify-between items-end gap-8 flex-wrap pt-9 pb-2">
          <h1 className="font-heading text-[clamp(26px,3vw,36px)] font-bold m-0 leading-[1.15]">
            تکمیلِ سفارش
          </h1>
          <div className="flex items-center gap-3 text-[13px] text-muted max-[1100px]:hidden [font-variant-numeric:tabular-nums]">
            <span>{toFa(items.reduce((n, it) => n + it.qty, 0))} کالا</span>
            <span className="w-[5px] h-[5px] rounded-full bg-copper inline-block" />
            <span>{formatToman(total)}</span>
          </div>
        </div>

        {/* Phones: the summary sits below the form, so keep the basket one tap away. */}
        <details className="min-[1100px]:hidden mt-4 rounded-[var(--radius)] border border-rule bg-surface">
          <summary className="flex items-center justify-between gap-3 min-h-12 px-4 cursor-pointer list-none text-[14px]">
            <span className="flex items-center gap-2 text-ink">
              <Icon name="bag" size={16} />
              {toFa(items.reduce((n, it) => n + it.qty, 0))} کالا
            </span>
            <span className="flex items-center gap-2 font-medium text-ink [font-variant-numeric:tabular-nums]">
              {formatToman(total)}
              <Icon name="chevron-down" size={14} className="text-muted" />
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
          <p
            className="mt-4 mb-0 flex items-start gap-2.5 rounded-[var(--radius)] border border-copper/30 bg-copper/[.06] px-4 py-3 text-[14px] leading-[1.8] text-ink-2"
            role="status"
          >
            <Icon name="refresh" size={16} className="text-copper-dark shrink-0 mt-1" />
            پرداختِ قبلیِ شما تأیید نشد. سبد خرید دست‌نخورده است و می‌توانید دوباره پرداخت کنید.
          </p>
        )}

        <div className="my-7">
          <div className="grid grid-cols-3 bg-surface rounded-[var(--radius)] border border-rule p-2 max-[640px]:p-1 max-[640px]:gap-1">
            {STEP_LABELS.map(({ name }, i) => {
              const isActive = i === step
              const isDone = i < step
              return (
                <button
                  key={i}
                  aria-current={isActive ? 'step' : undefined}
                  aria-disabled={!isActive && !isDone ? true : undefined}
                  className={`flex items-center gap-3.5 px-[18px] py-3.5 rounded-sm transition-colors relative max-[640px]:flex-col max-[640px]:gap-1.5 max-[640px]:px-1 max-[640px]:py-2.5 max-[640px]:text-center ${
                    isActive ? 'bg-ink text-bg' : isDone ? 'hover:bg-bg-2' : 'opacity-60'
                  }`}
                  onClick={() => {
                    if (isDone) goStep(i as CheckoutStep)
                  }}
                  style={{ cursor: isDone ? 'pointer' : isActive ? 'default' : 'not-allowed' }}
                >
                  <span
                    className={`w-9 h-9 max-[640px]:w-8 max-[640px]:h-8 rounded-full border-[1.5px] grid place-items-center text-sm font-semibold shrink-0 transition-all ${
                      isActive
                        ? 'bg-copper text-white border-copper'
                        : isDone
                          ? 'bg-ok text-white border-ok'
                          : 'border-rule bg-bg'
                    }`}
                  >
                    {isDone ? <Icon name="check" size={16} strokeWidth={2.5} /> : toFa(i + 1)}
                  </span>
                  <span className="flex flex-col gap-0.5 min-w-0">
                    <span
                      className={`font-heading text-[15px] max-[640px]:text-[13.5px] font-semibold leading-[1.2] transition-colors ${
                        isActive ? 'text-bg' : 'text-ink'
                      }`}
                    >
                      {name}
                    </span>
                  </span>
                  {isActive && (
                    <span className="mr-auto text-bg opacity-60 transition-opacity max-[640px]:hidden">
                      <Icon name="arrow-left" size={14} strokeWidth={1.8} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-[1fr_380px] max-[1100px]:grid-cols-1 gap-6 items-start">
          <div className="min-w-0">
            {step === 0 && !isLoggedIn && (
              <p className="m-0 mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[var(--radius)] border border-rule bg-bg-2/60 px-4 py-3 text-[13.5px] leading-[1.8] text-ink-2">
                <span className="inline-flex items-center gap-2">
                  <Icon name="user" size={16} className="text-copper-dark shrink-0" />
                  بدون ثبت‌نام ادامه دهید؛ شماره‌ی موبایل را در مرحله‌ی پرداخت با یک کد پیامکی تأیید
                  می‌کنید.
                </span>
                <button
                  type="button"
                  className="min-h-11 text-copper-dark underline underline-offset-4 hover:text-plum"
                  onClick={() => openLogin('با ورود، آدرس‌های ذخیره‌شده‌ی شما نمایش داده می‌شود.')}
                >
                  قبلاً خرید کرده‌اید؟ وارد شوید
                </button>
              </p>
            )}
            {step === 0 && isLoggedIn && !addressesLoaded && (
              <section
                className="bg-surface rounded-[var(--radius)] border border-rule px-9 pt-9 pb-8 max-[640px]:px-5 max-[640px]:py-6 animate-pulse"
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
                addrMissing={addrMissing}
                saveDefault={saveDefault}
                savingEdit={savingEdit}
                editError={editError}
                onSelectSaved={selectSavedAddr}
                onEditSaved={editSavedAddr}
                onAddNew={addNewAddr}
                onCancelForm={cancelAddrForm}
                onAddrChange={handleAddrChange}
                onSaveDefaultChange={setSaveDefault}
                onNotesChange={setOrderNotes}
                onSaveEdit={saveEditedAddr}
                onNext={() => addrValid && goStep(1)}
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
                subtotal={subtotal}
                deliveryOptions={deliveryOptions}
                onSelectShipping={setShipping}
                onSnappDayChange={setSnappDayIdx}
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
            shippingCost={shippingCost}
            freeShipping={subtotal >= FREE_SHIPPING_THRESHOLD}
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
