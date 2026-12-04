import { useState, useRef, memo, type FC } from 'react'
import type { ApiBanner } from '../../api/store'

import HeroSlider, { type SlideInfo, getFirstSlideInfo } from './HeroSlider'
import Icon from '../icons/Icon'
import { BTN_CLS } from '../ui/Button'
import { formatNumber, jalaliSeason, UNIT_SPACE } from '../../utils/format'
import { CLAIMS } from '../../data/claims'

function fmtPrice(raw?: string): string {
  const n = Number(raw)
  return raw && !isNaN(n) ? formatNumber(n) : (raw ?? '')
}

const Hero: FC<{ banners?: ApiBanner[] }> = ({ banners }) => {
  // Pre-populate the overlay with the first slide's info so SSR already shows the
  // banner's name and price — no repaint when useLayoutEffect reports the slide.
  const [slide, setSlide] = useState<SlideInfo>(() => getFirstSlideInfo(banners))
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  // The slider listens for swipes on the whole stage: the photo link covers the slides.
  const stageRef = useRef<HTMLDivElement>(null)

  return (
    <section className="pt-4 md:pt-7">
      <div className="max-w-[1480px] mx-auto px-[var(--pad)] grid grid-cols-[1.2fr_0.8fr] max-md:grid-cols-1 gap-3 md:gap-8 items-stretch min-h-[420px] max-md:min-h-0">
        {/* ── Dark stage (left). On phones its height is explicit (4:3 of the content
            width): every child is absolutely positioned, and iOS Safari collapsed the
            stretched grid item to 0px when the height came from aspect-ratio alone. ── */}
        <div
          ref={stageRef}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
          }}
          className="relative overflow-hidden touch-pan-y rounded-[var(--radius)] bg-[radial-gradient(120%_80%_at_80%_20%,var(--color-plum-dark)_0%,var(--color-plum)_50%,var(--color-plum-2)_100%)] text-bg isolate before:absolute before:inset-x-[-20%] before:bottom-[-40%] before:h-[60%] before:bg-[radial-gradient(50%_60%_at_50%_50%,color-mix(in_srgb,var(--color-copper)_25%,transparent),transparent_70%)] before:blur-[20px] before:-z-0 before:pointer-events-none min-h-[340px] max-md:min-h-0 max-md:self-start max-md:h-[calc((100vw-2*var(--pad))*0.75)]"
        >
          {/* No z-index on this wrapper: it must not form a stacking context, or the
              scrim below (z-3) would paint over the slider's arrows and counter (z-10). */}
          <div className="absolute inset-0">
            <HeroSlider
              onSlide={setSlide}
              banners={banners}
              held={hovered || focused}
              swipeRef={stageRef}
            />
          </div>

          {/* The whole photo opens the piece. Keyboard and screen-reader users get the same
              link through the name below, so this copy stays out of their way. Arrows sit
              above it (z-10). */}
          {slide.href && (
            <a
              href={slide.href}
              className="absolute inset-0 z-[2]"
              tabIndex={-1}
              aria-hidden="true"
              draggable={false}
            />
          )}

          {/* Overlay meta at bottom */}
          <div className="absolute bottom-0 inset-x-0 z-[3] flex justify-between items-end gap-5 px-5 md:px-8 pt-24 pb-5 md:pb-7 bg-[linear-gradient(to_top,rgb(0_0_0/0.72)_0%,rgb(0_0_0/0.38)_45%,transparent_100%)] pointer-events-none">
            <div className="min-w-0">
              <div className="text-[12.5px] text-white/80 leading-none mb-2">منتخب</div>
              {slide.href ? (
                <a
                  href={slide.href}
                  className="pointer-events-auto block font-heading text-lg md:text-[24px] font-bold text-white leading-[1.35] line-clamp-2 underline-offset-[6px] decoration-1 hover:underline focus-visible:outline-white"
                >
                  {slide.name}
                </a>
              ) : (
                <div className="font-heading text-lg md:text-[24px] font-bold text-white leading-[1.35] line-clamp-2">
                  {slide.name}
                </div>
              )}
            </div>
            {slide.price ? (
              <div className="flex flex-col items-end gap-1 shrink-0 [font-feature-settings:'tnum']">
                {slide.oldPrice ? (
                  <span className="text-[13px] line-through text-white/65 leading-none">
                    {fmtPrice(slide.oldPrice)}
                  </span>
                ) : null}
                <span className="font-heading text-xl md:text-[26px] font-bold text-white whitespace-nowrap leading-none">
                  {fmtPrice(slide.price)}
                  <small className="font-body text-[12.5px] font-normal text-white/80">
                    {UNIT_SPACE}تومان
                  </small>
                </span>
              </div>
            ) : null}
          </div>
        </div>

        {/* ── Copy (right) — open on the page background, not a second card. On phones it
            shrinks to the headline and CTA so the first products arrive sooner. ── */}
        <div className="relative flex flex-col justify-center isolate py-[clamp(4px,2.4vw,40px)] md:pe-[clamp(0px,1.5vw,24px)]">
          {/* Soft brand-tinted glow in the corner — derived from theme tokens */}
          <div
            aria-hidden="true"
            className="absolute -top-1/4 -start-1/4 w-[80%] aspect-square rounded-full max-md:hidden bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-copper)_12%,transparent),transparent)] -z-10 pointer-events-none"
          />

          <span className="inline-flex items-center gap-2 mb-4 md:mb-6 animate-rise max-md:hidden">
            <span className="w-5 h-px bg-copper-dark opacity-70" />
            <span className="text-[13px] font-medium text-copper-dark">تازه‌ها</span>
            <span className="text-copper-dark/50" aria-hidden="true">
              ·
            </span>
            <span className="text-[13px] text-copper-dark">{jalaliSeason()}</span>
          </span>

          {/* The page's only H1. On phones it is one short line so the first products stay
              close to the top; the banner above only names a product, not the shop. */}
          <h1 className="font-heading font-bold text-[22px] md:text-[clamp(28px,4.2vw,56px)] leading-[1.3] md:leading-[1.08] tracking-[-0.01em] m-0 mb-3 md:mb-6 text-ink">
            <span className="sr-only">فروشگاه جواهرات فانتزی لوکسرا: </span>
            استایلِ امروز، <br className="max-md:hidden" />
            <span className="text-copper-dark relative inline-block after:absolute after:-inset-x-1 after:bottom-[0.16em] after:h-[0.3em] after:bg-copper/[0.16] after:-z-10 after:rounded-sm">
              قیمتِ واقعی
            </span>
            .
          </h1>

          <p className="md:hidden text-ink-2 text-[14px] leading-[1.7] max-w-[36ch] m-0 mb-5">
            {CLAIMS.testedShort}
          </p>
          <p className="text-ink-2 text-[15px] md:text-[16px] leading-[1.9] max-w-[40ch] m-0 mb-7 md:mb-9 animate-rise max-md:hidden">
            {CLAIMS.kind} — گردنبند، دستبند، انگشتر و گوشواره از {CLAIMS.material}. {CLAIMS.tested}.
          </p>

          {/* The headline and this button are the LCP: they paint at once, never animated. */}
          <div className="flex items-center gap-5 flex-wrap">
            <a href="/category/new" className={`${BTN_CLS} max-sm:flex-1 max-sm:justify-center`}>
              مشاهده‌ی محصولات
              <span className="arr">
                <Icon name="arrow-left" size={16} />
              </span>
            </a>
            <a href="/about" className="link-draw">
              بیشتر بدانید
              <span className="sr-only"> درباره‌ی لوکسرا</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

export default memo(Hero)
