import { memo, type FC } from 'react'
import { BTN_CLS } from '../ui/Button'
import Icon from '../icons/Icon'
import { CLAIMS } from '../../data/claims'
import { formatNumber, UNIT_SPACE } from '../../utils/format'
import { imgSet } from '../../utils/cdnImage'
import type { Product } from '../../types'

/** One piece, large, so the home page is not three carousels in a row. */
const EditorialFeature: FC<{ product: Product }> = ({ product }) => {
  const href = `/product/${product.slug ?? product.id}`
  return (
    <section className="page-section page-section--compact" aria-labelledby="editorial-title">
      <div className="grid grid-cols-[1.05fr_0.95fr] max-md:grid-cols-1 gap-6 md:gap-12 items-center">
        {/* The photo repeats the title link beside it, so it stays out of the tab order and
            the accessibility tree; pointer users can still click it. */}
        <a href={href} className="block min-w-0" tabIndex={-1} aria-hidden="true">
          <span className="block aspect-square overflow-hidden rounded-[var(--radius-lg)] bg-bg-2">
            {product.imageUrl ? (
              <img
                {...imgSet(product.imageUrl, {
                  widths: [480, 720, 960],
                  ratio: 1,
                  sizes: '(max-width: 767px) calc(100vw - 40px), 42vw',
                })}
                alt=""
                width={960}
                height={960}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            ) : null}
          </span>
        </a>
        <div className="flex flex-col items-start gap-4 min-w-0 md:py-4">
          <span className="kicker">{product.cat || 'پیشنهاد لوکسرا'}</span>
          <h2
            id="editorial-title"
            className="font-heading font-bold text-[clamp(26px,3vw,40px)] leading-[1.25] m-0 text-ink [text-wrap:balance]"
          >
            <a href={href} className="hover:text-plum transition-colors duration-[var(--dur-fast)]">
              {product.fa}
            </a>
          </h2>
          <p className="m-0 font-heading font-bold text-[clamp(22px,2.4vw,30px)] text-ink leading-none [font-feature-settings:'tnum']">
            {formatNumber(product.price)}
            <small className="font-body text-[14px] font-normal text-muted">
              {UNIT_SPACE}تومان
            </small>
          </p>
          <p className="m-0 text-ink-2 text-[15px] leading-[1.8] max-w-[36ch]">
            {CLAIMS.testedShort}
          </p>
          <a href={href} className={`${BTN_CLS} max-sm:w-full max-sm:justify-center`}>
            دیدن جزئیات محصول
            <span className="arr">
              <Icon name="arrow-left" size={16} />
            </span>
          </a>
        </div>
      </div>
    </section>
  )
}

export default memo(EditorialFeature)
