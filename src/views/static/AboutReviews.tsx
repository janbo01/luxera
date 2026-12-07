import { useCallback, useState, type FC } from 'react'
import NazarkadeBadge from '../../components/shared/NazarkadeBadge'

/**
 * Customer reviews (Nazarkade badge) on the About page — the page's only interactive block,
 * so it is the only part that hydrates (client:load in pages/about.astro: the badge's load
 * timeout starts at mount). The whole block disappears if the badge can't load.
 */
const AboutReviews: FC = () => {
  const [showReviews, setShowReviews] = useState(true)
  const hideReviews = useCallback(() => setShowReviews(false), [])
  if (!showReviews) return null
  return (
    <section className="max-w-[var(--maxw)] mx-auto px-[var(--pad)] pt-[clamp(40px,5vw,72px)]">
      <div className="flex items-center justify-between gap-10 section-band ring-1 ring-rule rounded-[var(--radius-lg)] py-9 px-[clamp(24px,4vw,48px)] max-[640px]:flex-col max-[640px]:text-center max-[640px]:gap-6">
        <div className="max-w-[560px] flex flex-col gap-3 max-[640px]:items-center">
          <span className="kicker">نظر مشتریان</span>
          <h2 className="font-heading font-bold text-[clamp(22px,2.4vw,30px)] m-0 text-ink">
            تجربه‌ی خرید از لوکسرا، از زبان مشتریان
          </h2>
          <p className="text-sm leading-[1.85] text-ink-2 m-0">
            نظرات مشتریان لوکسرا در نظرکده، سایت مستقل ثبت نظر، منتشر می‌شود. اگر از ما خرید
            کرده‌اید، خوشحال می‌شویم تجربه‌تان را آنجا بنویسید.
          </p>
        </div>
        <div className="shrink-0">
          <NazarkadeBadge onFail={hideReviews} />
        </div>
      </div>
    </section>
  )
}

export default AboutReviews
