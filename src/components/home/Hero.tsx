import { useState, useRef, memo, type FC } from 'react'
import type { ApiBanner } from '../../api/store'

import HeroSlider, { type SlideInfo, getFirstSlideInfo } from './HeroSlider'
import Icon from '../icons/Icon'
import { BTN_CLS, BTN_GHOST_CLS } from '../ui/Button'
import { deadlineLine, formatFaDay, occasionDeadline } from '../../data/occasions'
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

  // The chip names the season's deadline while an order can still arrive for Yalda.
  const yalda = occasionDeadline('yalda')
  const yaldaLine =
    yalda && deadlineLine(yalda) ? `یلدا · سفارش تا ${formatFaDay(yalda.date)}` : null

  return (
    <section className="pt-6 md:pt-10">
      <div className="max-w-[1480px] mx-auto px-[var(--pad)] grid grid-cols-[1fr_1fr] max-md:grid-cols-1 gap-6 md:gap-10 items-stretch">
        {/* ── Copy, at the reading start (right) ── */}
        <div className="flex flex-col justify-center gap-5 md:gap-6 py-2 md:py-6">
          <span className="self-start inline-flex items-center gap-2 rounded-full bg-petal text-plum text-[13px] font-medium px-3.5 py-1.5">
            {yaldaLine ? (
              <>
                <Icon name="moon" size={14} />
                {yaldaLine}
              </>
            ) : (
              <>تازه‌ها · {jalaliSeason()}</>
            )}
          </span>

          {/* The page's only H1. Its two lines are the LCP: they paint at once, never animated. */}
          <h1 className="font-heading font-bold text-[30px] md:text-[clamp(32px,3.5vw,52px)] leading-[1.4] m-0 text-ink text-balance">
            زیورآلات فانتزی
            <br />
            <span className="text-copper-dark">برای هر روز و هر هدیه</span>
          </h1>

          <p className="text-ink-2 text-[15px] md:text-[17px] leading-[1.9] max-w-[44ch] m-0">
            گردنبند، گوشواره، دستبند و انگشتر از {CLAIMS.material}. {CLAIMS.tested}.
          </p>

          <div className="flex items-center gap-3 flex-wrap mt-1 max-sm:flex-col max-sm:items-stretch">
            <a href="/category/new" className={`${BTN_CLS} max-sm:justify-center`}>
              دیدن تازه‌ترین مدل‌ها
              <span className="arr">
                <Icon name="arrow-left" size={16} />
              </span>
            </a>
            <a href="/gift" className={`${BTN_GHOST_CLS} max-sm:justify-center`}>
              راهنمای انتخاب هدیه
            </a>
          </div>
        </div>

        {/* ── Photo card. On phones its height is explicit (4:3 of the content width): every
            child is absolutely positioned, and iOS Safari collapsed the stretched grid item to
            0px when the height came from aspect-ratio alone. ── */}
        <div
          ref={stageRef}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
          }}
          className="relative overflow-hidden touch-pan-y rounded-[var(--radius-lg)] bg-plate isolate min-h-[480px] max-md:min-h-0 max-md:h-[calc((100vw-2*var(--pad))*0.9)]"
        >
          {/* No z-index on this wrapper: it must not form a stacking context, or the
              price bar below (z-3) would paint over the slider's arrows and counter (z-10). */}
          <div className="absolute inset-0">
            <HeroSlider
              onSlide={setSlide}
              banners={banners}
              held={hovered || focused}
              swipeRef={stageRef}
            />
          </div>

          {/* The whole photo opens the piece. Keyboard and screen-reader users get the same
              link through the name below, so this copy stays out of their way. */}
          {slide.href && (
            <a
              href={slide.href}
              className="absolute inset-0 z-[2]"
              tabIndex={-1}
              aria-hidden="true"
              draggable={false}
            />
          )}

          {/* Light price bar on the photo, as in the design: label, name, price. */}
          <div className="absolute bottom-4 inset-x-4 md:bottom-5 md:inset-x-5 z-[3] flex justify-between items-center gap-4 rounded-[var(--radius)] bg-surface/95 backdrop-blur-[6px] px-4 py-3 md:px-5 md:py-3.5 shadow-[var(--shadow-soft)]">
            <div className="min-w-0 flex flex-col gap-0.5">
              <span className="text-[12px] text-muted leading-none">منتخب</span>
              {slide.href ? (
                <a
                  href={slide.href}
                  className="font-medium text-[14.5px] md:text-[15.5px] text-ink truncate hover:text-plum"
                >
                  {slide.name}
                </a>
              ) : (
                <span className="font-medium text-[14.5px] md:text-[15.5px] text-ink truncate">
                  {slide.name}
                </span>
              )}
            </div>
            {slide.price ? (
              <div className="flex flex-col items-end gap-0.5 shrink-0 [font-feature-settings:'tnum']">
                {slide.oldPrice ? (
                  <span className="text-[12.5px] line-through text-muted leading-none">
                    {fmtPrice(slide.oldPrice)}
                  </span>
                ) : null}
                <span className="font-heading text-[18px] md:text-[20px] font-bold text-ink whitespace-nowrap leading-none">
                  {fmtPrice(slide.price)}
                  <small className="font-body text-[12px] font-normal text-muted">
                    {UNIT_SPACE}تومان
                  </small>
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}

export default memo(Hero)
