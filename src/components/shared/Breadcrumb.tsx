import { Fragment, type FC } from 'react'
import Icon from '../icons/Icon'

interface CrumbItem {
  label: string
  to?: string
}

interface BreadcrumbProps {
  items: CrumbItem[]
  /** Replaces the page-width layout (max width, side padding, top space) for a breadcrumb
   *  that sits inside an already padded column. */
  className?: string
}

const PAGE_LAYOUT = 'max-w-[var(--maxw)] mx-auto px-[var(--pad)] pt-3 md:pt-4'

/** The site's one breadcrumb: a labelled nav around an ordered list, the last item marked as
 *  the current page, every link a 44px-tall target. */
const Breadcrumb: FC<BreadcrumbProps> = ({ items, className = PAGE_LAYOUT }) => (
  <nav aria-label="مسیر" className={`${className} min-w-0 text-[12.5px] text-muted`}>
    <ol className="m-0 p-0 list-none flex items-center gap-1.5 min-w-0">
      {items.map((item, i) => {
        const last = i === items.length - 1
        return (
          <Fragment key={i}>
            {i > 0 && (
              <li aria-hidden="true" className="flex shrink-0">
                <Icon name="chevron-left" size={11} className="opacity-50" />
              </li>
            )}
            <li className={`flex items-center min-h-11 ${last ? 'min-w-0' : 'shrink-0'}`}>
              {item.to && !last ? (
                <a
                  href={item.to}
                  className="inline-flex items-center min-h-11 px-1.5 -mx-1.5 hover:text-plum transition-colors"
                >
                  {item.label}
                </a>
              ) : (
                <span
                  className="text-ink truncate min-w-0"
                  aria-current={last ? 'page' : undefined}
                >
                  {item.label}
                </span>
              )}
            </li>
          </Fragment>
        )
      })}
    </ol>
  </nav>
)

export default Breadcrumb
