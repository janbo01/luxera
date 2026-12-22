import { useState, type FC } from 'react'

import { useScrollActiveIntoRow } from '../../hooks/useScrollActiveIntoRow'

import { CATEGORIES } from '../../data/categories'
import { CATEGORY_HEADINGS } from '../../data/storeCopy'
import type { Category } from '../../types'
import Breadcrumb from '../shared/Breadcrumb'

const CAT_DESC: Record<string, string> = {
  necklaces:
    'برای استفاده‌ی روزمره، گردنبندهای زنجیری ظریف را ببینید. اگر برای مهمانی انتخاب می‌کنید، مدل‌های نگین‌دار را هم مقایسه کنید.',
  bracelets:
    'از دستبندهای زنجیری تا مدل‌های حلقه‌ای را ببینید. برای انتخاب اندازه، طول دستبند را با دور مچتان مقایسه کنید.',
  rings:
    'برای انتخاب انگشتر فانتزی، حلقه‌های ساده و مدل‌های نگین‌دار را مقایسه کنید. پیش از سفارش، سایز مدل دلخواهتان را بررسی کنید.',
  earrings:
    'گوشواره‌های میخی، حلقه‌ای و آویز را ببینید و مدل دلخواهتان را برای استفاده‌ی روزمره یا مهمانی انتخاب کنید.',
  sets: 'اگر دنبال گردنبند و گوشواره‌ی هماهنگ هستید، ست‌ها را ببینید. در صفحه‌ی هر ست نوشته‌ایم چه زیورآلاتی دارد.',
  new: 'گردنبند، گوشواره، دستبند و انگشترهای تازه‌وارد لوکسرا را اینجا ببینید.',
  bridal: 'برای جشن نامزدی یا عروسی، حلقه‌ها و ست‌های نگین‌دار عروس را مقایسه کنید.',
  mens: 'مدل‌های مختلف انگشتر، دستبند و گردنبند مردانه را برای استفاده‌ی روزمره یا هدیه ببینید.',
}

const MAIN_CATS = CATEGORIES.filter((c) => !['new', 'bridal', 'mens'].includes(c.id))

interface CategoryHeroProps {
  category: Category
  catId: string
}

/**
 * Compact category header: the title and a one-line description that expands (the live
 * product count sits in the toolbar below), so the first products sit high on a phone. Trust points are left to the
 * site-wide band, and product thumbnails are gone (they repeated the grid right below).
 */
const CategoryHero: FC<CategoryHeroProps> = ({ category, catId }) => {
  const [expanded, setExpanded] = useState(false)
  const description = CAT_DESC[catId] ?? ''
  const navRef = useScrollActiveIntoRow<HTMLElement>(catId)

  return (
    <>
      <Breadcrumb className="pt-3" items={[{ label: 'خانه', to: '/' }, { label: category.fa }]} />

      <header className="mt-4 md:mt-6">
        <h1 className="t-h1 m-0 text-ink">{CATEGORY_HEADINGS[catId] ?? category.fa}</h1>
        {description && (
          <div className="mt-1.5 flex items-start gap-2 max-w-[72ch]">
            <p
              id="cat-desc"
              className={`m-0 text-[14px] leading-[1.9] text-ink-2 ${expanded ? '' : 'line-clamp-1 md:line-clamp-none'}`}
            >
              {description}
            </p>
            <button
              type="button"
              className="shrink-0 min-h-11 -my-2.5 px-1 text-[13px] text-muted underline underline-offset-4 cursor-pointer hover:text-ink md:hidden"
              aria-expanded={expanded}
              aria-controls="cat-desc"
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? 'کمتر' : 'بیشتر'}
            </button>
          </div>
        )}
      </header>

      {/* Category nav — horizontally scrollable on mobile */}
      <nav
        ref={navRef}
        aria-label="سایر دسته‌ها"
        className="mt-4 md:mt-5 flex gap-2 items-center pb-1 overflow-x-auto flex-nowrap scrollbar-none [margin-inline:calc(-1*var(--pad))] [padding-inline:var(--pad)] md:m-0 md:p-0 md:flex-wrap"
      >
        {MAIN_CATS.map((cat) => {
          const active = cat.id === catId
          return (
            <a
              key={cat.id}
              href={`/category/${cat.id}`}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex items-center gap-2 min-h-11 px-4 rounded-full text-[13px] border transition duration-[var(--dur-fast)] shrink-0 ${active ? 'bg-ink text-bg border-ink' : 'border-rule bg-surface hover:border-ink'}`}
            >
              {cat.fa}
            </a>
          )
        })}
      </nav>
    </>
  )
}

export default CategoryHero
