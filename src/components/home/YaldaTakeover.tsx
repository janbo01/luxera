import { memo, useMemo, type FC } from 'react'
import Icon from '../icons/Icon'
import { BTN_CLS } from '../ui/Button'
import { GiftBoxMark } from '../cart/CartGift'
import ProductCarousel from './ProductCarousel'
import { deadlineLine, formatFaDay, occasionDeadline } from '../../data/occasions'
import { yaldaEdit } from '../../utils/rails'

/**
 * Seasonal band and gift edit for Yalda. It appears a month ahead and disappears once no
 * delivery can arrive in time, so it never promises a date the shipping windows can't keep.
 */
const YaldaTakeover: FC = () => {
  const deadline = useMemo(() => occasionDeadline('yalda'), [])
  const line = deadline ? deadlineLine(deadline) : null
  if (!deadline || !line) return null

  return (
    <>
      <section className="page-section page-section--compact" aria-labelledby="yalda-title">
        <div className="relative overflow-hidden rounded-[var(--radius-lg)] bg-plum-dark text-[var(--color-petal)] px-[clamp(20px,4vw,56px)] py-[clamp(28px,4vw,52px)] grid grid-cols-[1fr_auto] max-md:grid-cols-1 gap-6 items-center">
          <div className="flex flex-col gap-3 min-w-0">
            <span className="text-[13px] font-medium opacity-80">
              یلدا · {formatFaDay(deadline.date)}
            </span>
            <h2
              id="yalda-title"
              className="font-heading font-bold text-[clamp(24px,3vw,38px)] leading-[1.2] m-0"
            >
              هدیه‌ی بلندترین شبِ سال
            </h2>
            <p className="m-0 text-[14.5px] leading-[1.85] opacity-90 max-w-[48ch]">
              اگر بسته‌بندی هدیه می‌خواهید، می‌توانید آن را به سفارش اضافه کنید و برای کارت یلدا
              پیام بنویسید.
            </p>
            <p className="m-0 text-[14px] leading-[1.8] flex items-start gap-2">
              <Icon name="truck" size={16} className="shrink-0 mt-1" />
              {line}
            </p>
            <a
              href="/gift?occasion=yalda"
              className={`${BTN_CLS} !bg-bg !text-ink self-start focus-visible:outline-[var(--color-petal)] mt-1 max-sm:self-stretch max-sm:justify-center`}
            >
              هدیه‌ی یلدا را پیدا کنید
              <span className="arr">
                <Icon name="gift" size={16} />
              </span>
            </a>
          </div>
          <div className="max-md:hidden rounded-[var(--radius-lg)] bg-[color-mix(in_srgb,var(--color-petal)_12%,transparent)] p-7">
            <GiftBoxMark size={116} />
          </div>
        </div>
      </section>
      <ProductCarousel
        sectionId="yalda"
        select={yaldaEdit}
        kicker="یلدا"
        title={
          <>
            گزیده‌ی <em>یلدا</em>
          </>
        }
        link="/gift?occasion=yalda"
      />
    </>
  )
}

export default memo(YaldaTakeover)
