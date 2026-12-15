import { memo, type FC } from 'react'
import Icon from '../icons/Icon'
import { imgSet } from '../../utils/cdnImage'

interface GiftBannerProps {
  /** Two product photos for the side of the band (from the home pool, on the server). */
  images?: string[]
}

// Shortcuts into the gift finder, one per question it asks.
const QUICK = [
  { href: '/gift?budget=b1', label: 'زیر ۲۵۰ هزار تومان' },
  { href: '/gift?for=mother', label: 'برای مادر' },
  { href: '/gift?occasion=anniversary', label: 'سالگرد' },
]

/** Entry point to the gift finder: copy, quick shortcuts and two photos, on the plum accent. */
const GiftBanner: FC<GiftBannerProps> = ({ images = [] }) => {
  const pics = images.slice(0, 2)
  return (
    <section
      className="page-section page-section--compact cv-auto"
      aria-labelledby="gift-banner-title"
    >
      <div className="rounded-[var(--radius-lg)] bg-plum text-[var(--color-petal)] overflow-hidden grid grid-cols-[1.1fr_0.9fr] max-md:grid-cols-1 [&_:focus-visible]:outline-[var(--color-petal)]">
        <div className="flex flex-col justify-center gap-4 px-[clamp(24px,4vw,56px)] py-[clamp(28px,4vw,52px)]">
          <h2 id="gift-banner-title" className="t-h2 m-0 text-bg">
            هدیه‌ی مناسب را در سه قدم پیدا کنید
          </h2>
          <p className="m-0 text-[15px] leading-[1.9] opacity-90 max-w-[46ch]">
            برای چه کسی، به چه مناسبتی و با چه بودجه‌ای؟ پیشنهادها همان لحظه به‌روز می‌شوند.
          </p>
          <ul className="list-none m-0 p-0 flex flex-wrap gap-2">
            {QUICK.map((q) => (
              <li key={q.href}>
                <a
                  href={q.href}
                  className="inline-flex items-center min-h-11 px-4 rounded-full ring-1 ring-inset ring-[var(--color-petal)]/40 text-[14px] text-bg transition-colors duration-[var(--dur-fast)] hover:bg-bg hover:text-ink"
                >
                  {q.label}
                </a>
              </li>
            ))}
          </ul>
          <a
            href="/gift"
            className="self-start inline-flex items-center gap-2.5 min-h-12 px-6 mt-1 rounded-full bg-bg text-ink text-[15px] font-medium transition-colors duration-[var(--dur-fast)] hover:bg-petal max-sm:self-stretch max-sm:justify-center"
          >
            شروع راهنمای هدیه
            <Icon name="gift" size={16} />
          </a>
        </div>
        {pics.length === 2 && (
          <div className="grid grid-cols-2 gap-0.5 min-h-[320px] max-md:hidden" aria-hidden="true">
            {pics.map((src) => (
              <img
                key={src}
                {...imgSet(src, { widths: [320, 480, 640], ratio: 0.75, sizes: '22vw' })}
                alt=""
                loading="lazy"
                decoding="async"
                width={320}
                height={427}
                className="w-full h-full object-cover"
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default memo(GiftBanner)
