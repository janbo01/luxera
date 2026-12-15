import { memo, useMemo, type FC } from 'react'
import Icon from '../icons/Icon'
import ProductCarousel from './ProductCarousel'
import { deadlineLine, formatFaDay, occasionDeadline } from '../../data/occasions'
import { yaldaEdit } from '../../utils/rails'

/**
 * The Yalda edit: one rail with its order-by line, shown a month ahead and gone once no
 * delivery can arrive in time, so it never promises a date the shipping windows can't keep.
 * (It used to sit under a separate full-width band that said the same thing.)
 */
const YaldaTakeover: FC = () => {
  const deadline = useMemo(() => occasionDeadline('yalda'), [])
  const line = deadline ? deadlineLine(deadline) : null
  if (!deadline || !line) return null

  return (
    <ProductCarousel
      sectionId="yalda"
      select={yaldaEdit}
      kicker={`یلدا · ${formatFaDay(deadline.date)}`}
      title={
        <>
          هدیه‌ی <em>یلدا</em>
        </>
      }
      link="/gift?occasion=yalda"
      subHeader={
        <p className="m-0 -mt-2 mb-5 flex items-start gap-2 text-[14px] leading-[1.8] text-ink-2">
          <Icon name="truck" size={16} className="shrink-0 mt-1 text-copper" />
          {line}
        </p>
      }
    />
  )
}

export default memo(YaldaTakeover)
