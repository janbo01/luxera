import { useEffect, useRef, useState, Fragment, type FC, type KeyboardEvent } from 'react'
import Icon from '../icons/Icon'
import { DELIVERY_PROMISE, SHIPPING, SHIPPING_LABEL, SHIPPING_NOTE } from '../../data/shipping'
import { PRODUCT_DETAIL } from '../../data/productDetail'
import { CLAIMS } from '../../data/claims'
import type { ProductDetail } from '../../types'

interface TabsProps {
  product?: ProductDetail
}

type TabId = 'desc' | 'specs' | 'care' | 'shipping'

/** Window event that selects the description tab and scrolls to it (fired by InfoPanel). */
const SHOW_DESC_EVENT = 'product:show-description'

const TAB_LABELS: { id: TabId; label: string }[] = [
  { id: 'desc', label: 'توضیحات' },
  { id: 'specs', label: 'مشخصات' },
  { id: 'care', label: 'نگهداری' },
  { id: 'shipping', label: 'ارسال و بازگشت' },
]

const Tabs: FC<TabsProps> = ({ product }) => {
  const [activeTab, setActiveTab] = useState<TabId>('desc')
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({})
  const p = product ?? PRODUCT_DETAIL

  // «توضیحات کامل» in the info panel (and a #details link) open the description tab,
  // whichever tab was showing, then bring the section into view.
  useEffect(() => {
    const showDesc = () => {
      setActiveTab('desc')
      requestAnimationFrame(() =>
        document.getElementById('details')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      )
    }
    const onHash = () => {
      if (window.location.hash === '#details') showDesc()
    }
    window.addEventListener(SHOW_DESC_EVENT, showDesc)
    window.addEventListener('hashchange', onHash)
    return () => {
      window.removeEventListener(SHOW_DESC_EVENT, showDesc)
      window.removeEventListener('hashchange', onHash)
    }
  }, [])

  // RTL: the left arrow goes to the next tab.
  const onTabKey = (e: KeyboardEvent) => {
    const i = TAB_LABELS.findIndex((t) => t.id === activeTab)
    const n = TAB_LABELS.length
    const to =
      e.key === 'ArrowLeft'
        ? (i + 1) % n
        : e.key === 'ArrowRight'
          ? (i - 1 + n) % n
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? n - 1
              : -1
    if (to < 0) return
    e.preventDefault()
    const id = TAB_LABELS[to].id
    setActiveTab(id)
    tabRefs.current[id]?.focus()
  }
  const panelProps = (id: TabId) => ({
    role: 'tabpanel' as const,
    id: `tab-panel-${id}`,
    'aria-labelledby': `tab-${id}`,
    tabIndex: 0,
  })
  // Reference data moved here from the top of the info panel.
  const specs: string[][] = [
    ...p.specs,
    ['کد محصول', `LUX-${p.id.slice(0, 6).toUpperCase()}`],
    ...(p.en && p.en !== p.fa ? [['نام لاتین', p.en]] : []),
  ]

  return (
    <section id="details" className="pt-8 md:pt-[72px] px-[var(--pad)] mb-0 scroll-mt-24">
      {/* Four short tabs share the width on phones, so none is cut off. */}
      <div
        role="tablist"
        aria-label="جزئیات محصول"
        className="grid grid-cols-4 md:flex md:items-center border-b border-rule"
        onKeyDown={onTabKey}
      >
        {TAB_LABELS.map(({ id, label }) => (
          <button
            key={id}
            ref={(el) => {
              tabRefs.current[id] = el
            }}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={activeTab === id}
            aria-controls={`tab-panel-${id}`}
            tabIndex={activeTab === id ? 0 : -1}
            className={`px-1 md:px-[22px] py-4 md:py-[18px] font-body text-[13.5px] md:text-[14px] border-b-2 -mb-px transition-colors duration-[var(--dur-fast)] relative whitespace-nowrap text-center ${activeTab === id ? 'border-b-ink text-ink font-semibold' : 'border-b-transparent text-muted font-medium hover:text-ink-2'}`}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="py-10">
        {/* Description */}
        <div
          className={`${p.highlights.length > 0 ? 'grid-cols-2' : 'grid-cols-1'} gap-12 items-start max-md:grid-cols-1 max-md:gap-8 ${activeTab === 'desc' ? 'grid' : 'hidden'}`}
          {...panelProps('desc')}
        >
          <div>
            <h2 className="font-heading text-[24px] font-bold m-0 mb-4 leading-[1.2] flex items-center gap-2.5">
              درباره‌ی این قطعه
            </h2>
            {p.description.split('\n\n').map((para, i) => (
              <p key={i} className="m-0 mb-3.5 text-[15px] leading-[1.95] text-ink-2 max-w-[68ch]">
                {para}
              </p>
            ))}
          </div>
          {p.highlights.length > 0 && (
            <div>
              <h3 className="font-heading text-[18px] font-semibold m-0 mb-4 flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-xs bg-bg-2 grid place-items-center text-copper">
                  <Icon name="check" size={11} strokeWidth={2.4} />
                </span>
                ویژگی‌های اصلی
              </h3>
              <ul className="flex flex-col gap-3 list-none p-0 m-0">
                {p.highlights.map((h, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 px-4 py-3.5 bg-surface border border-rule rounded-sm text-[14px] leading-[1.55]"
                  >
                    <span className="w-[22px] h-[22px] rounded-full bg-bg-2 grid place-items-center text-copper flex-shrink-0 mt-0.5">
                      <Icon name="check" size={11} strokeWidth={2.4} />
                    </span>
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Specs */}
        <div
          className={`grid-cols-2 gap-12 items-start max-md:grid-cols-1 max-md:gap-8 ${activeTab === 'specs' ? 'grid' : 'hidden'}`}
          {...panelProps('specs')}
        >
          <div>
            <h2 className="font-heading text-[24px] font-bold m-0 mb-4 leading-[1.2] flex items-center gap-2.5">
              مشخصاتِ فنی
            </h2>
            <div className="grid [grid-template-columns:auto_1fr] border-t border-rule text-[14px]">
              {specs.map(([k, v], i) => (
                <Fragment key={i}>
                  <span className="py-3.5 border-b border-rule text-muted font-body text-[13px] pe-6">
                    {k}
                  </span>
                  {/* Only Latin codes are isolated; «۴۵ سانت» keeps its Persian order. */}
                  <span className="py-3.5 border-b border-rule text-ink-2">
                    {/[A-Za-z]/.test(v) ? <bdi>{v}</bdi> : v}
                  </span>
                </Fragment>
              ))}
            </div>
          </div>
          <div>
            <h3 className="font-heading text-[18px] font-semibold m-0 mb-4 flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-xs bg-bg-2 grid place-items-center text-copper">
                <Icon name="shield" size={13} strokeWidth={2} />
              </span>
              کیفیت و اصالت
            </h3>
            <ul className="flex flex-col gap-3 list-none p-0 m-0">
              <li className="flex items-start gap-3 px-4 py-3.5 bg-surface border border-rule rounded-sm text-[14px] leading-[1.55]">
                <span className="w-[22px] h-[22px] rounded-full bg-bg-2 grid place-items-center text-copper flex-shrink-0 mt-0.5">
                  <Icon name="check" size={11} strokeWidth={2.4} />
                </span>
                انتخاب و تأیید کیفیت توسط تیم لوکسرا
              </li>
              <li className="flex items-start gap-3 px-4 py-3.5 bg-surface border border-rule rounded-sm text-[14px] leading-[1.55]">
                <span className="w-[22px] h-[22px] rounded-full bg-bg-2 grid place-items-center text-copper flex-shrink-0 mt-0.5">
                  <Icon name="check" size={11} strokeWidth={2.4} />
                </span>
                {CLAIMS.material}
              </li>
              <li className="flex items-start gap-3 px-4 py-3.5 bg-surface border border-rule rounded-sm text-[14px] leading-[1.55]">
                <span className="w-[22px] h-[22px] rounded-full bg-bg-2 grid place-items-center text-copper flex-shrink-0 mt-0.5">
                  <Icon name="check" size={11} strokeWidth={2.4} />
                </span>
                {CLAIMS.tested}
              </li>
            </ul>
          </div>
        </div>

        {/* Care */}
        <div
          className={`grid-cols-2 gap-12 items-start max-md:grid-cols-1 max-md:gap-8 ${activeTab === 'care' ? 'grid' : 'hidden'}`}
          {...panelProps('care')}
        >
          <div>
            <h2 className="font-heading text-[24px] font-bold m-0 mb-4 leading-[1.2] flex items-center gap-2.5">
              نگهداری
            </h2>
            <p className="m-0 mb-3.5 text-[15px] leading-[1.95] text-ink-2 max-w-[55ch]">
              برای حفظ درخشش قطعه، چند نکته‌ی ساده را رعایت کنید: قطعه را پیش از حمام، شنا یا ورزش
              از خود جدا کنید. در تماس با عطر، اسپری مو و موادِ شوینده قرار ندهید. پس از هر بار
              استفاده، با پارچه‌ای نرم آن را تمیز کنید و در کیسه‌ی مخملیِ همراه نگه دارید.
            </p>
          </div>
          <div>
            <h3 className="font-heading text-[18px] font-semibold m-0 mb-4 flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-xs bg-bg-2 grid place-items-center text-copper">
                <Icon name="info" size={13} strokeWidth={2} />
              </span>
              توصیه‌های روزمره
            </h3>
            <ul className="flex flex-col gap-3 list-none p-0 m-0">
              <li className="flex items-start gap-3 px-4 py-3.5 bg-surface border border-rule rounded-sm text-[14px] leading-[1.55]">
                <span className="w-[22px] h-[22px] rounded-full bg-bg-2 grid place-items-center text-copper flex-shrink-0 mt-0.5">
                  <Icon name="check" size={11} strokeWidth={2.4} />
                </span>
                پارچه‌ی مخصوصِ پولیش — هر دو هفته یک بار
              </li>
              <li className="flex items-start gap-3 px-4 py-3.5 bg-surface border border-rule rounded-sm text-[14px] leading-[1.55]">
                <span className="w-[22px] h-[22px] rounded-full bg-bg-2 grid place-items-center text-copper flex-shrink-0 mt-0.5">
                  <Icon name="check" size={11} strokeWidth={2.4} />
                </span>
                دور از رطوبت و گرمای مستقیم
              </li>
              <li className="flex items-start gap-3 px-4 py-3.5 bg-surface border border-rule rounded-sm text-[14px] leading-[1.55]">
                <span className="w-[22px] h-[22px] rounded-full bg-bg-2 grid place-items-center text-copper flex-shrink-0 mt-0.5">
                  <Icon name="check" size={11} strokeWidth={2.4} />
                </span>
                نگه‌داری در جعبه‌ی برند، جدا از سایرِ زیورآلات
              </li>
            </ul>
          </div>
        </div>

        {/* Shipping */}
        <div
          className={`grid-cols-2 gap-12 items-start max-md:grid-cols-1 max-md:gap-8 ${activeTab === 'shipping' ? 'grid' : 'hidden'}`}
          {...panelProps('shipping')}
        >
          <div>
            <h2 className="font-heading text-[24px] font-bold m-0 mb-4 leading-[1.2] flex items-center gap-2.5">
              ارسال و بازگشت
            </h2>
            <p className="m-0 mb-3.5 text-[15px] leading-[1.95] text-ink-2 max-w-[55ch]">
              {DELIVERY_PROMISE.tehran}. {DELIVERY_PROMISE.iran}. ارسال {SHIPPING_LABEL} است:
              هزینه‌اش به مبلغ سفارش اضافه نمی‌شود و {SHIPPING_NOTE}
            </p>
            <p className="m-0 mb-3.5 text-[15px] leading-[1.95] text-ink-2 max-w-[55ch]">
              {CLAIMS.returns}: {CLAIMS.returnsDetail}. پس از این مهلت امکان پذیرش مرجوعی وجود
              ندارد.
            </p>
          </div>
          <div>
            <h3 className="font-heading text-[18px] font-semibold m-0 mb-4 flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-xs bg-bg-2 grid place-items-center text-copper">
                <Icon name="truck" size={13} strokeWidth={2} />
              </span>
              روش‌های ارسال
            </h3>
            <ul className="flex flex-col gap-3 list-none p-0 m-0">
              {SHIPPING.map((o) => (
                <li
                  key={o.id}
                  className="flex items-start gap-3 px-4 py-3.5 bg-surface border border-rule rounded-sm text-[14px] leading-[1.55]"
                >
                  <span className="w-[22px] h-[22px] rounded-full bg-bg-2 grid place-items-center text-copper flex-shrink-0 mt-0.5">
                    <Icon name="check" size={11} strokeWidth={2.4} />
                  </span>
                  {o.name} · {o.teheranOnly ? 'فقط تهران' : 'سراسر ایران'} ·{' '}
                  {o.teheranOnly ? 'همان روز یا روز بعد' : o.etaLabel}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Tabs
