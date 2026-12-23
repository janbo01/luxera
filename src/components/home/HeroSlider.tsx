import {
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
  useRef,
  type FC,
  type RefObject,
} from 'react'
import { Pause, Play } from 'lucide-react'
import Icon from '../icons/Icon'
import { Illustration } from '../../illustrations'
import { formatPaddedIndex, toFa } from '../../utils/format'
import { imgSet, HERO_LCP } from '../../utils/cdnImage'
import type { HeroTone } from '../../types'
import { listBanners, type ApiBanner } from '../../api/store'

interface Slide {
  key: string
  tone: HeroTone
  illus?: string
  imageUrl?: string
  linkUrl?: string
  tag: string
  caption: string
  price?: string
  oldPrice?: string
}

export interface SlideInfo {
  name: string
  href?: string
  price?: string
  oldPrice?: string
}

const TONES: HeroTone[] = ['plum', 'sand', 'copper']

const FALLBACK_SLIDES: Slide[] = [
  {
    key: 'plum',
    tone: 'plum',
    illus: 'NecklaceB',
    tag: 'N°۰۱ — Mahtab',
    caption: 'گردنبند آوای مهتاب',
  },
  { key: 'sand', tone: 'sand', illus: 'RingA', tag: 'N°۰۲ — Satin', caption: 'انگشتر ساتن' },
  {
    key: 'copper',
    tone: 'copper',
    illus: 'EarringB',
    tag: 'N°۰۳ — Mina',
    caption: 'گوشواره میناکار',
  },
]

function bannerToSlide(b: ApiBanner, i: number): Slide {
  const product = b.product
  const linkUrl = b.link_url || (product ? `/product/${product.slug ?? product.id}` : undefined)

  return {
    key: b.id,
    tone: TONES[i % TONES.length],
    imageUrl: b.image_url || product?.image_url || undefined,
    linkUrl,
    tag: b.subtitle || `N°${String(i + 1).padStart(2, '0')}`,
    caption: b.title || product?.title_fa || product?.title || '',
    price: product?.price || undefined,
    oldPrice: product?.old_price || undefined,
  }
}

declare global {
  interface Window {
    __BANNERS_INITIAL__?: ApiBanner[]
  }
}

// Banners arrive as a prop from the page's server render, so SSR and the client's first
// render produce identical markup (no React #418) and the real photo is in the first
// paint. Illustrations are only a fallback when the banner API had nothing.
function getInitialSlides(banners?: ApiBanner[]): Slide[] {
  return banners?.length ? banners.map(bannerToSlide) : FALLBACK_SLIDES
}

export function getFirstSlideInfo(banners?: ApiBanner[]): SlideInfo {
  const slides = getInitialSlides(banners)
  const first = slides[0]
  return {
    name: first?.caption ?? '',
    href: first?.linkUrl,
    price: first?.price,
    oldPrice: first?.oldPrice,
  }
}

interface HeroSliderProps {
  onSlide?: (info: SlideInfo) => void
  /** Banners from the server render. When absent, they are fetched after mount. */
  banners?: ApiBanner[]
  /** The pointer or keyboard focus is on the banner: hold the current slide. */
  held?: boolean
  /** Element that listens for swipes. Hero passes its stage, since the photo link it lays
   *  over the slider would otherwise catch every touch. Defaults to the slider itself. */
  swipeRef?: RefObject<HTMLElement | null>
}

// A horizontal drag past this many pixels changes slide; a mostly-vertical one is a page scroll.
const SWIPE_MIN = 40
// Up to this many slides get dots; more would crowd the corner, so the counter shows instead.
const MAX_DOTS = 5

const HeroSlider: FC<HeroSliderProps> = ({ onSlide, banners, held = false, swipeRef }) => {
  // Banners fetched on the client when the server render had none.
  const [fetchedSlides, setFetchedSlides] = useState<Slide[] | null>(null)
  const [idx, setIdx] = useState(0)
  const onSlideRef = useRef(onSlide)
  useLayoutEffect(() => {
    onSlideRef.current = onSlide
  })

  const initialSlides = useMemo(() => getInitialSlides(banners), [banners])
  const slides = fetchedSlides ?? initialSlides

  useEffect(() => {
    if (banners?.length) return
    listBanners()
      .then((list) => {
        if (list.length > 0) setFetchedSlides(list.map(bannerToSlide))
      })
      .catch(() => {})
  }, [banners])

  const total = slides.length
  // Autoplay stops for good once the visitor presses pause, and while the tab is hidden.
  const [stopped, setStopped] = useState(false)
  const [tabHidden, setTabHidden] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    const onVis = () => setTabHidden(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])
  const autoplay = total > 1 && !reducedMotion
  // Rotation waits for the visitor's first scroll, tap, key or pointer move: the first screen
  // stays still while it loads and is read (a slide swap mid-load also cost Speed Index).
  const [engaged, setEngaged] = useState(false)
  useEffect(() => {
    if (!autoplay || engaged) return
    const events = ['scroll', 'pointermove', 'pointerdown', 'keydown', 'touchstart'] as const
    const on = () => setEngaged(true)
    events.forEach((e) => window.addEventListener(e, on, { once: true, passive: true }))
    return () => events.forEach((e) => window.removeEventListener(e, on))
  }, [autoplay, engaged])

  useEffect(() => {
    if (!autoplay || !engaged || stopped || held || tabHidden) return
    const t = setInterval(() => setIdx((i) => (i + 1) % total), 5500)
    return () => clearInterval(t)
  }, [autoplay, engaged, stopped, held, tabHidden, total])

  useLayoutEffect(() => {
    const s = slides[idx]
    if (s)
      onSlideRef.current?.({
        name: s.caption,
        href: s.linkUrl,
        price: s.price,
        oldPrice: s.oldPrice,
      })
  }, [idx, slides])

  const go = useCallback((n: number) => setIdx((n + total) % total), [total])

  // Swipe: pointer events on the stage (touch-action: pan-y in CSS leaves vertical scrolling
  // to the browser). In RTL the next slide sits to the left, so a drag to the right brings
  // it in; in LTR it is the other way round. A swipe swallows the click that follows it, so
  // releasing over the photo link does not also open the product.
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = swipeRef?.current ?? rootRef.current
    if (!el || total < 2) return
    let start: { x: number; y: number; id: number } | null = null
    let swiped = false
    const onDown = (e: PointerEvent) => {
      if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return
      start = { x: e.clientX, y: e.clientY, id: e.pointerId }
      swiped = false
    }
    const onMove = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return
      const dx = e.clientX - start.x
      const dy = e.clientY - start.y
      // The gesture turned into a vertical scroll: let it go.
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) start = null
    }
    const onUp = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return
      const dx = e.clientX - start.x
      const dy = e.clientY - start.y
      start = null
      if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy) * 1.5) return
      const rtl = getComputedStyle(el).direction === 'rtl'
      const forward = rtl ? dx > 0 : dx < 0
      swiped = true
      setIdx((i) => (i + (forward ? 1 : -1) + total) % total)
    }
    const onCancel = () => {
      start = null
    }
    const onClick = (e: MouseEvent) => {
      if (!swiped) return
      swiped = false
      e.preventDefault()
      e.stopPropagation()
    }
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onCancel)
    el.addEventListener('click', onClick, true)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onCancel)
      el.removeEventListener('click', onClick, true)
    }
  }, [swipeRef, total])

  const showDots = total > 1 && total <= MAX_DOTS

  return (
    <div
      ref={rootRef}
      className="hero-slider"
      role="region"
      aria-roledescription={total > 1 ? 'carousel' : undefined}
      aria-label="منتخب‌ها"
    >
      {slides.map((slide, i) => (
        <div
          key={slide.key}
          className={`hero-slide hero-slide--${slide.tone} ${i === idx ? 'is-active' : ''}`}
          role="group"
          aria-roledescription={total > 1 ? 'slide' : undefined}
          aria-label={total > 1 ? `اسلاید ${toFa(i + 1)} از ${toFa(total)}` : slide.caption}
          aria-hidden={i !== idx || undefined}
          inert={i !== idx}
        >
          <span className="hero-slide__tag">{slide.tag}</span>
          <div className="hero-slide__art">
            <div className={slide.imageUrl ? 'has-image' : ''}>
              {slide.imageUrl ? (
                <img
                  {...imgSet(slide.imageUrl, {
                    widths: [...HERO_LCP.widths],
                    sizes: HERO_LCP.sizes,
                  })}
                  alt={slide.caption}
                  width={960}
                  height={960}
                  className="w-full h-full object-cover"
                  draggable={false}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  fetchPriority={i === 0 ? 'high' : 'low'}
                  decoding="async"
                />
              ) : (
                <Illustration name={slide.illus ?? 'NecklaceB'} />
              )}
            </div>
          </div>
          <span className="hero-slide__caption">{slide.caption}</span>
          {slide.price && (
            <span className="hero-slide__price">
              {slide.oldPrice && <s className="hero-slide__old-price">{slide.oldPrice}</s>}
              {slide.price}
            </span>
          )}
        </div>
      ))}

      {total > MAX_DOTS && (
        <span className="hero-slider__count" aria-hidden="true">
          {formatPaddedIndex(idx + 1)} / {formatPaddedIndex(total)}
        </span>
      )}

      {showDots && (
        <div className="hero-slider__nav">
          {slides.map((slide, i) => (
            <button
              key={slide.key}
              type="button"
              className={`hero-slider__dot ${i === idx ? 'is-active' : ''}`}
              onClick={() => go(i)}
              aria-label={`نمایش اسلاید ${toFa(i + 1)} از ${toFa(total)}`}
              aria-current={i === idx || undefined}
            />
          ))}
        </div>
      )}

      {total > 1 && (
        <div className="hero-slider__arrows">
          {autoplay && (
            <button
              className="hero-slider__arrow"
              onClick={() => setStopped((v) => !v)}
              aria-label={stopped ? 'پخش خودکار اسلایدها' : 'توقف پخش خودکار اسلایدها'}
            >
              {stopped ? (
                <Play size={15} strokeWidth={1.8} />
              ) : (
                <Pause size={15} strokeWidth={1.8} />
              )}
            </button>
          )}
          <button
            className="hero-slider__arrow"
            onClick={() => go(idx - 1)}
            aria-label="اسلاید قبلی"
          >
            <Icon name="arrow-right" size={16} />
          </button>
          <button
            className="hero-slider__arrow"
            onClick={() => go(idx + 1)}
            aria-label="اسلاید بعدی"
          >
            <Icon name="arrow-left" size={16} />
          </button>
        </div>
      )}
    </div>
  )
}

export default HeroSlider
