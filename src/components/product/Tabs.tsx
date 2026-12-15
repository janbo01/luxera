import { useEffect, useState, Fragment, type FC, type ReactNode } from 'react'
import Icon from '../icons/Icon'
import { DELIVERY_PROMISE, SHIPPING, SHIPPING_LABEL, SHIPPING_NOTE } from '../../data/shipping'
import { PRODUCT_DETAIL } from '../../data/productDetail'
import { CLAIMS } from '../../data/claims'
import { scrollBehavior } from '../../utils/motion'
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

/** One fold-out section: the summary is the section's heading. */
const FoldSection: FC<{
  id: TabId
  open: boolean
  onToggle: (open: boolean) => void
  children: ReactNode
}> = ({ id, open, onToggle, children }) => (
  <details
    open={open}
    onToggle={(e) => onToggle(e.currentTarget.open)}
    className="group border-b border-rule"
  >
    <summary className="flex items-center justify-between gap-3 min-h-14 py-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
      <h2 className="m-0 font-body text-[15.5px] font-semibold text-ink">
        {TAB_LABELS.find((t) => t.id === id)!.label}
      </h2>
      <Icon
        name="chevron-down"
        size={16}
        className="text-muted transition-transform duration-[var(--dur-fast)] group-open:rotate-180"
      />
    </summary>
    <div className="pb-6">{children}</div>
  </details>
)

const Tabs: FC<TabsProps> = ({ product }) => {
  // Which sections are open; the description starts open, the rest folded.
  const [open, setOpen] = useState<Record<TabId, boolean>>({
    desc: true,
    specs: false,
    care: false,
    shipping: false,
  })
  const p = product ?? PRODUCT_DETAIL

  // «توضیحات کامل» in the info panel (and a #details link) open the description and bring
  // it into view.
  useEffect(() => {
    const showDesc = () => {
      setOpen((o) => ({ ...o, desc: true }))
      requestAnimationFrame(() =>
        document
          .getElementById('details')
          ?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }),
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

  const sec = (id: TabId) => ({
    id,
    open: open[id],
    onToggle: (isOpen: boolean) => setOpen((o) => (o[id] === isOpen ? o : { ...o, [id]: isOpen })),
  })

  // Reference data moved here from the top of the info panel.
  const specs: string[][] = [
    ...p.specs,
    ['کد محصول', `LUX-${p.id.slice(0, 6).toUpperCase()}`],
    ...(p.en && p.en !== p.fa ? [['نام لاتین', p.en]] : []),
  ]

  return (
    <section
      id="details"
      aria-label="جزئیات محصول"
      className="mt-6 border-t border-rule scroll-mt-24"
    >
      {/* Description */}
      <FoldSection {...sec('desc')}>
        <div className="grid grid-cols-1 gap-6">
          <div>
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
      </FoldSection>
      <FoldSection {...sec('specs')}>
        <div className="grid grid-cols-1 gap-6">
          <div>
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
                در لوکسرا کیفیت مدل‌ها را پیش از فروش بررسی می‌کنیم.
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
      </FoldSection>
      <FoldSection {...sec('care')}>
        <div className="grid grid-cols-1 gap-6">
          <div>
            <p className="m-0 mb-3.5 text-[15px] leading-[1.95] text-ink-2 max-w-[55ch]">
              پیش از حمام، شنا یا ورزش زیورآلاتتان را دربیاورید. نگذارید عطر، اسپری مو یا مواد
              شوینده با آن‌ها تماس پیدا کند. پس از هر بار استفاده، با پارچه‌ای نرم تمیزشان کنید و در
              کیسه‌ی پارچه‌ای نگه دارید.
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
                هر دو هفته یک بار با دستمال مخصوص زیورآلات تمیز کنید.
              </li>
              <li className="flex items-start gap-3 px-4 py-3.5 bg-surface border border-rule rounded-sm text-[14px] leading-[1.55]">
                <span className="w-[22px] h-[22px] rounded-full bg-bg-2 grid place-items-center text-copper flex-shrink-0 mt-0.5">
                  <Icon name="check" size={11} strokeWidth={2.4} />
                </span>
                دور از رطوبت و گرمای مستقیم نگه دارید.
              </li>
              <li className="flex items-start gap-3 px-4 py-3.5 bg-surface border border-rule rounded-sm text-[14px] leading-[1.55]">
                <span className="w-[22px] h-[22px] rounded-full bg-bg-2 grid place-items-center text-copper flex-shrink-0 mt-0.5">
                  <Icon name="check" size={11} strokeWidth={2.4} />
                </span>
                هر قطعه را جدا بگذارید تا زیورآلات روی هم خط نیندازند.
              </li>
            </ul>
          </div>
        </div>

        {/* Shipping */}
      </FoldSection>
      <FoldSection {...sec('shipping')}>
        <div className="grid grid-cols-1 gap-6">
          <div>
            <p className="m-0 mb-3.5 text-[15px] leading-[1.95] text-ink-2 max-w-[55ch]">
              {DELIVERY_PROMISE.tehran}. {DELIVERY_PROMISE.iran}. ارسال {SHIPPING_LABEL} است.{' '}
              {SHIPPING_NOTE}
            </p>
            <p className="m-0 mb-3.5 text-[15px] leading-[1.95] text-ink-2 max-w-[55ch]">
              می‌توانید محصول را {CLAIMS.returnsDetail} برگردانید. پس از این مهلت، درخواست بازگشت
              پذیرفته نمی‌شود.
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
                  {o.name} · {o.teheranOnly ? 'فقط تهران' : 'سراسر ایران'} · {o.etaLabel}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </FoldSection>
    </section>
  )
}

export default Tabs
