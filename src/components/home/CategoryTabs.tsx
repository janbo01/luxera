import { useRef, useState, type FC, type KeyboardEvent } from 'react'
import ProductCarousel from './ProductCarousel'

const TABS = [
  { id: 'necklaces', label: 'گردنبند' },
  { id: 'rings', label: 'انگشتر' },
  { id: 'earrings', label: 'گوشواره' },
  { id: 'bracelets', label: 'دستبند' },
] as const

type TabId = (typeof TABS)[number]['id']

/**
 * One carousel with category tabs, replacing four stacked per-category carousels. The rail is
 * not re-keyed per tab, so switching keeps keyboard focus on the tab list.
 * Each tab keeps its own sectionId, so the server-injected products for it still load instantly.
 */
const CategoryTabs: FC<{ exclude?: ReadonlySet<string> }> = ({ exclude }) => {
  const [active, setActive] = useState<TabId>('necklaces')
  const tab = TABS.find((t) => t.id === active) ?? TABS[0]
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  // Arrow keys move between tabs; in RTL the left arrow goes to the next one.
  const onKeyDown = (e: KeyboardEvent) => {
    const i = TABS.findIndex((t) => t.id === active)
    let to: number
    if (e.key === 'ArrowLeft') to = (i + 1) % TABS.length
    else if (e.key === 'ArrowRight') to = (i - 1 + TABS.length) % TABS.length
    else if (e.key === 'Home') to = 0
    else if (e.key === 'End') to = TABS.length - 1
    else return
    e.preventDefault()
    const next = TABS[to].id
    setActive(next)
    tabRefs.current[next]?.focus()
  }

  const tabList = (
    <div
      role="tablist"
      aria-label="دسته‌بندی محصولات"
      className="flex gap-2 overflow-x-auto scrollbar-none mb-5 -mt-1"
      onKeyDown={onKeyDown}
    >
      {TABS.map((t) => (
        <button
          key={t.id}
          ref={(el) => {
            tabRefs.current[t.id] = el
          }}
          type="button"
          role="tab"
          id={`home-tab-${t.id}`}
          aria-selected={t.id === active}
          aria-controls="home-tabpanel"
          tabIndex={t.id === active ? 0 : -1}
          onClick={() => setActive(t.id)}
          className={`shrink-0 min-h-11 px-5 rounded-full text-[14px] cursor-pointer transition-colors duration-[var(--dur-fast)] ${t.id === active ? 'bg-ink text-bg' : 'bg-surface ring-1 ring-inset ring-rule text-ink-2 hover:ring-ink'}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  )

  return (
    <ProductCarousel
      sectionId={tab.id}
      kicker="از هر دسته"
      title={
        <>
          محصولات <em>{tab.label}</em>
        </>
      }
      link={`/category/${tab.id}`}
      catSlug={tab.id}
      exclude={exclude}
      subHeader={tabList}
      panel={{ id: 'home-tabpanel', labelledBy: `home-tab-${tab.id}` }}
    />
  )
}

export default CategoryTabs
