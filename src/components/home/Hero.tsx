import { useState, useRef, memo, type FC } from 'react'
import type { ApiBanner } from '../../api/store'

import HeroSlider, { type SlideInfo, getFirstSlideInfo } from './HeroSlider'
import Icon from '../icons/Icon'
import { BTN_CLS, BTN_GHOST_CLS } from '../ui/Button'
import { deadlineLine, formatFaDay, occasionDeadline } from '../../data/occasions'
import { formatNumber, jalaliSeason, UNIT_SPACE } from '../../utils/format'
import { CLAIMS } from '../../data/claims'
import { SHIPPING_LABEL } from '../../data/shipping'

/** The four promises under the hero, each with the detail a shopper asks next. */
const PROMISES = [
  { icon: 'truck', title: 'ارسال به سراسر ایران', note: `${SHIPPING_LABEL}، با کد رهگیری` },
  { icon: 'refresh', title: CLAIMS.returns, note: 'بدون هزینه، پس از دریافت' },
  { icon: 'shield', title: CLAIMS.material, note: CLAIMS.testedShort },
  { icon: 'lock', title: 'پرداخت امن', note: 'از درگاه بانکی' },
] as const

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
        {/* ── Copy, at the reading start (right): a plum card, so the offer reads as one
            block beside the photo. Text on it is text-bg, which the theme keeps ≥4.5:1 on
            plum (utils/themeTokens.ts). ── */}
        <div className="flex flex-col justify-center gap-5 md:gap-6 rounded-[var(--radius-xl)] bg-plum text-bg p-[clamp(24px,4vw,56px)]">
          <span className="self-start inline-flex items-center gap-2 rounded-full bg-bg/15 text-bg text-[13px] font-medium px-3.5 py-1.5">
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
          <h1 className="font-heading font-bold text-[30px] md:text-[clamp(32px,3.5vw,52px)] leading-[1.4] m-0 text-bg text-balance">
            زیورآلات فانتزی
            <br />
            <span className="font-normal">برای هر روز و هر هدیه</span>
          </h1>

          <p className="text-bg/90 text-[15px] md:text-[17px] leading-[1.9] max-w-[44ch] m-0">
            گردنبند، گوشواره، دستبند و انگشتر از {CLAIMS.material}. {CLAIMS.tested}.
          </p>

          <div className="flex items-center gap-3 flex-wrap mt-1 max-sm:flex-col max-sm:items-stretch">
            <a
              href="/category/new"
              className={`${BTN_CLS} !bg-bg !text-ink !border-bg hover:!bg-petal hover:!border-petal max-sm:justify-center`}
            >
              دیدن تازه‌ترین مدل‌ها
              <span className="arr">
                <Icon name="arrow-left" size={16} />
              </span>
            </a>
            {/* Phones: one main button and a text link, not two full-width buttons in a row. */}
            <a
              href="/gift"
              className={`${BTN_GHOST_CLS} !text-bg !border-bg/40 hover:!bg-bg hover:!text-ink max-sm:justify-center max-sm:!border-transparent max-sm:!bg-transparent max-sm:hover:!text-bg max-sm:underline max-sm:underline-offset-4 max-sm:min-h-11`}
            >
              راهنمای انتخاب هدیه
            </a>
          </div>
        </div>

        {/* ── Photo card. On phones its height is explicit (4:3 of the content width): every
            child is absolutely positioned, and iOS Safari collapsed the stretched grid item to
            0px when the height came from aspect-ratio alone. Phones show it first, so the
            piece is on screen at once instead of below two buttons. ── */}
        <div
          ref={stageRef}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
          }}
          className="relative overflow-hidden touch-pan-y rounded-[var(--radius-lg)] bg-plate isolate min-h-[480px] max-md:min-h-0 max-md:order-first max-md:h-[calc((100vw-2*var(--pad))*0.75)]"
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
                  className="font-medium text-[14.5px] md:text-[15.5px] text-ink leading-[1.5] line-clamp-2 md:line-clamp-1 hover:text-plum"
                >
                  {slide.name}
                </a>
              ) : (
                <span className="font-medium text-[14.5px] md:text-[15.5px] text-ink leading-[1.5] line-clamp-2 md:line-clamp-1">
                  {slide.name}
                </span>
              )}
            </div>
            {slide.price ? (
              <div className="flex flex-col items-end gap-0.5 shrink-0">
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

      {/* Promises: one row under the hero, four answers a first-time shopper looks for. */}
      <div className="max-w-[1480px] mx-auto px-[var(--pad)] mt-6 md:mt-8">
        <ul
          aria-label="خدمات لوکسرا"
          className="m-0 p-0 list-none grid grid-cols-4 max-lg:grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-lg)] bg-rule ring-1 ring-rule"
        >
          {PROMISES.map((p) => (
            <li
              key={p.title}
              className="flex items-center gap-3 bg-surface px-5 py-4 max-sm:px-3.5 max-sm:py-3"
            >
              <span className="w-10 h-10 shrink-0 rounded-full bg-bg-2 grid place-items-center text-plum max-sm:hidden">
                <Icon name={p.icon} size={18} strokeWidth={1.6} />
              </span>
              <span className="flex flex-col min-w-0">
                <b className="font-heading font-semibold text-[15px] max-sm:text-[13.5px] text-ink">
                  {p.title}
                </b>
                <span className="text-[13px] max-sm:text-[12px] text-muted leading-[1.6]">
                  {p.note}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default memo(Hero)
