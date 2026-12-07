import { memo, type FC } from 'react'
import Icon from '../icons/Icon'
import { Illustration } from '../../illustrations'
import { imgUrl } from '../../utils/cdnImage'
import { toFa } from '../../utils/format'
import type { Product } from '../../types'

/**
 * Sold pieces, folded away at the end of a listing instead of greying out the grid. Each
 * links to its page, which keeps the «موجود شد خبرم کن» form and similar pieces. Starts open
 * when the grid above is empty, since the page then points the shopper here.
 */
const SoldStrip: FC<{
  products: Product[]
  /** Start unfolded (nothing else is in stock). */ open?: boolean
}> = ({ products, open = false }) => (
  <details open={open} className="group mt-14 border-t border-rule pt-6">
    <summary className="flex items-center justify-between gap-3 min-h-12 cursor-pointer list-none">
      <span className="flex flex-col gap-0.5">
        <span className="font-heading text-[17px] font-semibold text-ink">محصولات ناموجود</span>
        <span className="text-[13px] text-muted">
          {toFa(products.length)} محصول ناموجود است. برای دریافت پیامک موجودی، محصول دلخواهتان را
          انتخاب کنید.
        </span>
      </span>
      <Icon
        name="chevron-down"
        size={16}
        className="text-muted transition-transform duration-[var(--dur-fast)] group-open:rotate-180"
      />
    </summary>
    <ul className="mt-4 m-0 p-0 list-none flex gap-3 overflow-x-auto scrollbar-none pb-2 -mx-[var(--pad)] px-[var(--pad)]">
      {products.map((p) => (
        <li key={p.id} className="shrink-0 w-[132px]">
          <a href={`/product/${p.slug ?? p.id}`} className="group/sold flex flex-col gap-2">
            <span className="aspect-square rounded-[var(--radius)] bg-plate overflow-hidden grid place-items-center text-ink-2 [&>svg]:w-3/5 [&>svg]:h-auto">
              {p.imageUrl ? (
                <img
                  src={imgUrl(p.imageUrl, 264, 264)}
                  alt=""
                  width={132}
                  height={132}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover opacity-70 transition-opacity group-hover/sold:opacity-100"
                />
              ) : (
                <Illustration name={p.illus} />
              )}
            </span>
            <span className="text-[13px] leading-[1.5] text-ink line-clamp-2">{p.fa}</span>
            <span className="text-[12.5px] text-copper-dark inline-flex items-center gap-1">
              <Icon name="bell" size={12} />
              خبرم کن
            </span>
          </a>
        </li>
      ))}
    </ul>
  </details>
)

export default memo(SoldStrip)
