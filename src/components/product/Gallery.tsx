import { useState, type FC } from 'react'
import GalleryLightbox from './GalleryLightbox'
import Icon from '../icons/Icon'
import { Illustration } from '../../illustrations'
import { formatPaddedIndex, toFa } from '../../utils/format'
import { PRODUCT_GALLERY } from '../../data/productDetail'
import { useGallery } from '../../hooks/useGallery'
import { imgSet, imgUrl } from '../../utils/cdnImage'
import { GALLERY_HERO_IMG, HERO_NAME } from '../../utils/productMorph'
import type { ApiProductImage } from '../../api/product'

interface GalleryProps {
  images?: ApiProductImage[]
  productName?: string
}

const TONE_BG: Record<string, string> = {
  plum: 'bg-[linear-gradient(160deg,var(--color-plum-dark),var(--color-plum))] text-bg/90',
  copper: 'bg-[linear-gradient(160deg,var(--color-copper),var(--color-copper-dark))] text-bg/90',
  sand: 'bg-bg/[6%]',
}

const Gallery: FC<GalleryProps> = ({ images, productName = 'محصول' }) => {
  const galleryImages = images
  const count =
    galleryImages && galleryImages.length > 0 ? galleryImages.length : PRODUCT_GALLERY.length

  const hasApiImages = galleryImages && galleryImages.length > 0
  const [lightbox, setLightbox] = useState(false)
  const { activeIdx, selectThumb, swipeHandlers } = useGallery({
    count,
    onTap: hasApiImages ? () => setLightbox(true) : undefined,
  })
  // A single photo has nothing to page through: no counter, arrows or thumbnail strip.
  const multiple = count > 1

  return (
    <div
      className={`lg:sticky lg:top-[96px] rounded-[var(--radius)] overflow-hidden bg-surface ring-1 ring-inset ring-rule text-ink isolate grid max-lg:relative max-lg:flex max-lg:flex-col ${multiple ? '[grid-template-columns:100px_minmax(0,1fr)]' : 'grid-cols-1'}`}
    >
      {/* Main image — 1:1 square at every width: the photos are square, and a shorter box on
          phones would crop the clasp or the foot of a pendant. */}
      {/* Swipe to page through, tap (or click) to open the zoom; the buttons below do the
          same for keyboard users. */}
      <div
        className={`relative z-[1] min-w-0 aspect-square lg:row-start-1 touch-pan-y ${multiple ? 'lg:col-start-2' : ''} ${hasApiImages ? 'cursor-zoom-in' : ''}`}
        data-vt-hero
        style={{ viewTransitionName: HERO_NAME }}
        {...swipeHandlers}
        onClick={(e) => {
          if (hasApiImages && !(e.target as Element).closest('button')) setLightbox(true)
        }}
      >
        {hasApiImages
          ? galleryImages.map((img, i) => (
              <div
                key={img.id}
                aria-hidden={i !== activeIdx || undefined}
                className={`absolute inset-0 flex items-center justify-center transition-opacity duration-[var(--dur-panel)] ease-[var(--ease-lux)] ${i === activeIdx ? 'opacity-100 pointer-events-auto z-[1]' : 'opacity-0 pointer-events-none z-0'}`}
              >
                <span className="absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_40%,color-mix(in_srgb,var(--color-copper)_8%,transparent),transparent_70%)] pointer-events-none" />
                <img
                  {...imgSet(img.url, GALLERY_HERO_IMG)}
                  alt={`${productName}، تصویر ${toFa(i + 1)}`}
                  width={960}
                  height={960}
                  className="w-full h-full object-cover"
                  loading={i === 0 ? 'eager' : 'lazy'}
                  fetchPriority={i === 0 ? 'high' : 'auto'}
                  decoding="async"
                />
              </div>
            ))
          : PRODUCT_GALLERY.map((item, i) => (
              <div
                key={item.tone}
                className={`absolute inset-0 flex items-center justify-center [&>svg]:w-[48%] [&>svg]:h-auto transition-opacity duration-[var(--dur-panel)] ease-[var(--ease-lux)] ${i === activeIdx ? 'opacity-100 pointer-events-auto z-[1]' : 'opacity-0 pointer-events-none z-0'}`}
              >
                <span className="absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_40%,color-mix(in_srgb,var(--color-copper)_8%,transparent),transparent_70%)] pointer-events-none" />
                <Illustration name={item.illus} />
              </div>
            ))}

        {hasApiImages && (
          <button
            data-vt-chrome
            onClick={() => setLightbox(true)}
            aria-label="بزرگ‌نمایی تصویر"
            className="absolute top-3 end-3 z-[2] w-11 h-11 rounded-full bg-surface/90 backdrop-blur-[8px] shadow-[var(--shadow-soft)] grid place-items-center text-ink transition-colors hover:bg-ink hover:text-bg"
          >
            <Icon name="search" size={16} />
          </button>
        )}

        {/* Bottom caption + nav */}
        {multiple && (
          <div
            data-vt-chrome
            className="absolute bottom-0 inset-x-0 z-[2] flex items-center justify-between p-3 sm:p-4 pointer-events-none"
          >
            <span className="font-mono text-[12px] text-ink bg-surface/85 backdrop-blur-[8px] rounded-full px-3 py-1.5 shadow-[var(--shadow-soft)]">
              <span aria-hidden="true">
                {formatPaddedIndex(activeIdx + 1)} / {formatPaddedIndex(count)}
              </span>
              <span className="sr-only">{`تصویر ${toFa(activeIdx + 1)} از ${toFa(count)}، ${productName}`}</span>
            </span>
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <button
                onClick={() => selectThumb(Math.max(0, activeIdx - 1))}
                disabled={activeIdx === 0}
                aria-label="تصویر قبلی"
                className="w-11 h-11 rounded-full bg-surface/90 backdrop-blur-[8px] shadow-[var(--shadow-soft)] grid place-items-center text-ink transition-colors hover:bg-ink hover:text-bg disabled:opacity-40"
              >
                <Icon name="arrow-right" size={13} />
              </button>
              <button
                onClick={() => selectThumb(Math.min(count - 1, activeIdx + 1))}
                disabled={activeIdx === count - 1}
                aria-label="تصویر بعدی"
                className="w-11 h-11 rounded-full bg-surface/90 backdrop-blur-[8px] shadow-[var(--shadow-soft)] grid place-items-center text-ink transition-colors hover:bg-ink hover:text-bg disabled:opacity-40 rotate-180"
              >
                <Icon name="arrow-right" size={13} />
              </button>
            </div>
          </div>
        )}
      </div>
      {/* Thumbs come after the photo in the DOM, as they do on screen on phones: first in
          the DOM (and moved down with order-last), a slow connection painted them on top
          until the photo's markup arrived and pushed them 260px down. On desktop they're
          placed in column 1 (the right, in RTL) explicitly. h-0 + min-h-full: the strip
          scrolls inside the photo's height instead of setting it — six thumbs used to make
          the row taller than the square, which then widened past its column and clipped
          the zoom button and the arrows. */}
      <div
        className={`lg:col-start-1 lg:row-start-1 lg:h-0 lg:min-h-full flex flex-col gap-1.5 overflow-y-auto p-2 scrollbar-none max-lg:flex-row max-lg:overflow-x-auto max-lg:overflow-y-hidden max-lg:py-2 max-lg:px-3 max-lg:border-t max-lg:border-rule ${multiple ? '' : 'hidden'}`}
      >
        {hasApiImages
          ? galleryImages.map((img, i) => (
              <button
                key={img.id}
                className={`w-full aspect-square flex-shrink-0 rounded-sm overflow-hidden border-2 transition duration-[var(--dur-fast)] max-lg:w-[58px] max-lg:h-[58px] ${i === activeIdx ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100 hover:border-rule'}`}
                onClick={() => selectThumb(i)}
                aria-current={i === activeIdx || undefined}
                aria-label={`تصویر ${formatPaddedIndex(i + 1)}`}
              >
                <img
                  src={imgUrl(img.url, 200, 200)}
                  alt={`${productName}، تصویر ${formatPaddedIndex(i + 1)}`}
                  width={100}
                  height={100}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </button>
            ))
          : PRODUCT_GALLERY.map((item, i) => (
              <button
                key={item.tone}
                className={`w-full aspect-square flex-shrink-0 rounded-sm overflow-hidden border-2 transition duration-[var(--dur-fast)] flex items-center justify-center [&>svg]:w-[60%] [&>svg]:h-auto max-lg:w-[58px] max-lg:h-[58px] ${TONE_BG[item.tone] ?? ''} ${i === activeIdx ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100 hover:border-rule'}`}
                onClick={() => selectThumb(i)}
                aria-current={i === activeIdx || undefined}
                aria-label={`تصویر ${formatPaddedIndex(i + 1)}`}
              >
                <Illustration name={item.illus} />
              </button>
            ))}
      </div>

      {lightbox && hasApiImages && (
        <GalleryLightbox
          images={galleryImages}
          index={activeIdx}
          productName={productName}
          onIndexChange={selectThumb}
          onClose={() => setLightbox(false)}
        />
      )}
    </div>
  )
}

export default Gallery
