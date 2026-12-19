import { memo, type FC, type ReactNode } from 'react'

interface SectionHeaderProps {
  /** Small line above the title. */
  kicker?: string
  /** Wrap the second word in <em> for the two-tone title. */
  title: ReactNode
  /** View-all link and carousel arrows. */
  aside?: ReactNode
  headClass?: string
  /** id for the heading, so the section can be aria-labelledby it. */
  id?: string
}

// One header for every rail and section, so the page reads as one template. Title and aside
// share a row at every width, so the aside never costs phone users an extra line of scroll.
const SectionHeader: FC<SectionHeaderProps> = ({ kicker, title, aside, headClass, id }) => (
  <div className={headClass ?? 'flex items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-8'}>
    <div className="min-w-0 flex flex-col items-start gap-2">
      {kicker && <span className="kicker">{kicker}</span>}
      <h2
        id={id}
        className="t-h2 m-0 text-ink [&_em]:text-plum [&_em]:font-normal [&_em]:not-italic"
      >
        {title}
      </h2>
    </div>
    {aside ? <div className="flex items-center gap-2 shrink-0 sm:gap-3">{aside}</div> : null}
  </div>
)

export default memo(SectionHeader)
