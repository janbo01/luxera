import type { FC } from 'react'
import { toFa } from '../../utils/format'

/** The count on the cart and wishlist icons, the same in the header and the bottom nav.
 *  Decorative: the icon's own label carries the number for screen readers. */
const CountBadge: FC<{ count: number; className?: string }> = ({ count, className = '' }) =>
  count > 0 ? (
    <span
      aria-hidden="true"
      className={`absolute min-w-[18px] h-[18px] px-1 rounded-full bg-copper text-bg text-[12px] font-semibold leading-none grid place-items-center [font-feature-settings:'tnum'] ${className}`}
    >
      {count > 9 ? '۹+' : toFa(count)}
    </span>
  ) : null

export default CountBadge
