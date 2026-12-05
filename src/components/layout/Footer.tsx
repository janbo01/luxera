import { type FC, useMemo } from 'react'
import { IconInstagram, IconWhatsApp, IconBale, IconIta } from '../icons/BrandIcons'
import EnamadLogo from '../shared/EnamadLogo'
import Wordmark from '../shared/Wordmark'
import { useSettingsStore } from '../../store/settingsStore'
import { useHydrated } from '../../hooks/useHydrated'
import { CATEGORIES } from '../../data/categories'
import { LABELS } from '../../data/navigation'
import { jalaliYear } from '../../utils/format'
import { CLAIMS } from '../../data/claims'
import { SHIPPING_LABEL } from '../../data/shipping'
interface SocialSettings {
  instagram_url: string
  whatsapp_number: string
  bale_link: string
  ita_link: string
  support_phone: string
  support_landline: string
}

declare global {
  interface Window {
    __FOOTER_INITIAL__?: {
      categories: Array<{ id: string; name: string }>
      collections: Array<{ id: string; slug: string; name_fa: string }>
    }
  }
}

type NavLink = { label: string; to: string }

function makeCatLinks(cats: Array<{ id: string; name: string }>): NavLink[] {
  return cats.slice(0, 6).map((c) => ({ label: c.name, to: `/category/${c.id}` }))
}

const STATIC_CAT_LINKS: NavLink[] = CATEGORIES.slice(0, 6).map((c) => ({
  label: c.fa,
  to: `/category/${c.id}`,
}))

const STATIC_COLS = [
  {
    title: 'پشتیبانی',
    links: [
      { label: 'پیگیری سفارش', to: '/account#orders' },
      { label: 'ارسال و تحویل', to: '/shipping' },
      { label: 'بازگشت کالا', to: '/shipping#returns' },
      { label: 'راهنمای سایز', to: '/faq#size' },
      { label: 'پرسش‌های متداول', to: '/faq' },
    ],
  },
  {
    title: 'درباره‌ی ما',
    links: [
      { label: 'درباره‌ی لوکسرا', to: '/about' },
      { label: LABELS.blog, to: '/blog' },
      { label: 'تماس با ما', to: '/contact' },
      { label: 'حریم خصوصی', to: '/privacy' },
      { label: 'شرایط استفاده', to: '/terms' },
    ],
  },
]

interface FooterProps {
  initialSettings?: SocialSettings
}

const Footer: FC<FooterProps> = ({ initialSettings }) => {
  // Store values take over after useStoreTheme populates them; SSR prop provides the
  // same data for the initial render so there is no hydration mismatch or CLS.
  const storeInstagram = useSettingsStore((s) => s.instagram_url)
  const storeWhatsapp = useSettingsStore((s) => s.whatsapp_number)
  const storeBale = useSettingsStore((s) => s.bale_link)
  const storeIta = useSettingsStore((s) => s.ita_link)

  const instagram_url = storeInstagram || initialSettings?.instagram_url || ''
  const whatsapp_number = storeWhatsapp || initialSettings?.whatsapp_number || ''
  const bale_link = storeBale || initialSettings?.bale_link || ''
  const ita_link = storeIta || initialSettings?.ita_link || ''

  // The server can't read window.__FOOTER_INITIAL__, so SSR renders STATIC_CAT_LINKS.
  // Gate the window read on hydration so the first client render also uses the static
  // list (matching SSR), then swaps to the injected categories after mount. Reading the
  // window value during the first client render would mismatch SSR and crash hydration
  // (React #418). STATIC_CAT_LINKS has the same length, so there's no layout shift.
  const hydrated = useHydrated()
  const categoryLinks: NavLink[] =
    hydrated && window.__FOOTER_INITIAL__?.categories?.length
      ? makeCatLinks(window.__FOOTER_INITIAL__.categories)
      : STATIC_CAT_LINKS

  const socialLinks = useMemo(
    () =>
      [
        instagram_url && {
          href: instagram_url,
          icon: <IconInstagram size={14} />,
          label: 'اینستاگرام',
        },
        whatsapp_number && {
          href: `https://api.whatsapp.com/send/?phone=${whatsapp_number.replace(/\D/g, '')}&text&type=phone_number&app_absent=0`,
          icon: <IconWhatsApp size={14} />,
          label: 'واتس‌اپ',
        },
        bale_link && { href: bale_link, icon: <IconBale size={14} />, label: 'بله' },
        ita_link && { href: ita_link, icon: <IconIta size={14} />, label: 'ایتا' },
      ].filter(Boolean) as { href: string; icon: React.ReactNode; label: string }[],
    [instagram_url, whatsapp_number, bale_link, ita_link],
  )

  const col = 'flex flex-col'
  // Every link is a full-height row (40px desktop / 44px touch) so they're easy to hit,
  // while the rows themselves provide the vertical rhythm instead of a gap.
  const colLink =
    'inline-flex items-center min-h-10 max-md:min-h-11 text-[14.5px] text-ink-2 transition-colors duration-[var(--dur-fast)] hover:text-plum'

  return (
    <footer className="mt-[clamp(32px,5vw,72px)] pt-[clamp(44px,5vw,72px)] pb-6 max-[720px]:pb-[calc(56px+env(safe-area-inset-bottom)+16px)] px-[var(--pad)] text-ink-2 bg-bg-2/60 border-t border-rule">
      <div className="grid grid-cols-[1.6fr_repeat(3,1fr)] max-lg:grid-cols-2 max-md:grid-cols-2 gap-12 max-md:gap-8 pb-12 border-b border-rule max-w-[1480px] mx-auto">
        {/* Brand column */}
        <div className="flex flex-col gap-[18px] max-w-[34ch] max-md:col-span-2">
          <Wordmark className="self-start text-[42px] text-ink" />
          <p className="text-ink-2 text-[14.5px] leading-[1.9] m-0">
            {CLAIMS.kind} از {CLAIMS.material} — با ارسال {SHIPPING_LABEL} به سراسر ایران و{' '}
            {CLAIMS.returns}.
          </p>
          {socialLinks.length > 0 && (
            <div className="flex gap-2 mt-1">
              {socialLinks.map(({ href, icon, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-11 h-11 rounded-full border border-rule bg-surface grid place-items-center text-ink-2 transition-colors duration-[var(--dur-fast)] hover:bg-ink hover:text-bg hover:border-ink [&>svg]:w-4 [&>svg]:h-4"
                >
                  {icon}
                </a>
              ))}
            </div>
          )}

          {/* Trust badge */}
          <div className="mt-1 pt-5 border-t border-rule">
            <div className="inline-flex items-center gap-3 rounded-[var(--radius)] border border-rule bg-surface px-4 py-3">
              <EnamadLogo />
              <div className="flex flex-col gap-1.5">
                <span className="text-[12.5px] font-semibold text-ink leading-none">
                  نماد اعتماد الکترونیکی
                </span>
                <span className="text-[12.5px] text-muted leading-none">فروشگاه معتبر</span>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h2 className="font-heading text-[16px] font-bold mb-2 text-ink m-0">فروشگاه</h2>
          <ul className={`list-none p-0 m-0 ${col}`}>
            {categoryLinks.map(({ label, to }) => (
              <li key={to}>
                <a href={to} className={colLink}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {STATIC_COLS.map(({ title, links }) => (
          <div key={title}>
            <h2 className="font-heading text-[16px] font-bold mb-2 text-ink m-0">{title}</h2>
            <ul className={`list-none p-0 m-0 ${col}`}>
              {links.map(({ label, to }) => (
                <li key={label}>
                  <a href={to} className={colLink}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="pt-6 flex justify-between items-center flex-wrap gap-x-4 gap-y-2 text-[13px] text-muted max-w-[1480px] mx-auto">
        <span>© {jalaliYear()} لوکسرا — تمامی حقوق محفوظ است.</span>
        <span>لوکسرا · تهران</span>
      </div>
    </footer>
  )
}

export default Footer
