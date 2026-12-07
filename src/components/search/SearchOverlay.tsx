import { useEffect, useRef, useMemo, type FC } from 'react'
import { useNavigate } from '../../hooks/useNavigate'
import Icon from '../icons/Icon'
import LoadError from '../shared/LoadError'
import { Illustration } from '../../illustrations'
import { useSearchStore } from '../../store/searchStore'
import { useDialog } from '../../hooks/useDialog'
import { formatToman, toFa } from '../../utils/format'
import { imgUrl } from '../../utils/cdnImage'
import { NAV_LINKS } from '../../data/navigation'
import { isSoldOut } from '../../utils/stock'

// Shown when there's nothing typed and no history yet, so the panel is never a dead end.
const SHORTCUTS = [
  ...NAV_LINKS.filter((l) => l.to.startsWith('/category/')),
  { to: '/collections', label: 'کالکشن‌ها' },
  { to: '/gift', label: 'راهنمای هدیه' },
]

const SearchOverlay: FC = () => {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)

  const {
    isOpen,
    query,
    results,
    searching,
    failed,
    recentSearches,
    close,
    setQuery,
    commit,
    removeRecent,
    clearRecent,
  } = useSearchStore()

  const rootRef = useRef<HTMLDivElement>(null)
  useDialog(rootRef, isOpen, close, { initialFocus: inputRef })

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // ⌘K / Ctrl+K — the shortcut advertised on the header search pill.
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        const s = useSearchStore.getState()
        if (s.isOpen) s.close()
        else s.open()
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  const handleSubmit = (q: string) => {
    if (!q.trim()) return
    commit(q)
    close()
    navigate(`/search?q=${encodeURIComponent(q.trim())}`)
  }

  const highlightRe = useMemo(() => {
    const trimmed = query.trim()
    if (!trimmed) return null
    return new RegExp(`(${trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
  }, [query])

  const highlight = (text: string) => {
    if (!highlightRe) return text
    const parts = text.split(highlightRe)
    return parts.map((part, i) =>
      highlightRe.test(part) ? (
        <mark key={i} className="bg-plum/10 text-plum rounded-xs px-0.5">
          {part}
        </mark>
      ) : (
        part
      ),
    )
  }

  const showRecents = query.trim().length < 2
  const hasResults = results.products.length > 0 || results.categories.length > 0

  // One line for screen readers, always mounted while the panel is open, so the count is
  // announced each time the results settle rather than only when a region first appears.
  const status = showRecents
    ? ''
    : searching
      ? 'در حال جست‌وجو…'
      : failed
        ? ''
        : hasResults
          ? [
              results.products.length > 0 && `${toFa(results.products.length)} محصول`,
              results.categories.length > 0 && `${toFa(results.categories.length)} دسته`,
            ]
              .filter(Boolean)
              .join('، ')
          : 'نتیجه‌ای پیدا نشد'

  const shortcuts = (
    <div className="px-6 py-5">
      <div className="label-fa mb-3">میانبرها</div>
      <div className="flex flex-wrap gap-2">
        {SHORTCUTS.map((l) => (
          <button
            key={l.to}
            type="button"
            className="inline-flex items-center min-h-11 px-4 rounded-full border border-rule bg-bg text-[14.5px] text-ink-2 transition-colors duration-[var(--dur-fast)] hover:border-ink hover:text-ink"
            onClick={() => {
              close()
              navigate(l.to)
            }}
          >
            {l.label}
          </button>
        ))}
      </div>
    </div>
  )

  if (!isOpen) return null

  const rowHover = 'hover:bg-[var(--color-bg-2)]'
  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[var(--z-drawer)] flex flex-col items-center sm:px-4 animate-overlay-in"
      role="dialog"
      aria-label="جست‌وجو"
      aria-modal
    >
      {/* Backdrop */}
      <div className="absolute inset-0 scrim" onClick={close} aria-hidden />

      {/* Panel */}
      <div className="relative w-full max-w-[720px] bg-surface rounded-b-[var(--radius-lg)] sm:rounded-[var(--radius-lg)] sm:mt-[8vh] overflow-hidden shadow-[0_24px_64px_color-mix(in_srgb,var(--color-ink)_26%,transparent)] animate-panel-drop max-h-[90dvh] flex flex-col">
        {/* Input row: a plum underline while the field has focus (the input itself has no outline) */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-rule transition-shadow duration-[var(--dur-fast)] has-[input:focus-visible]:shadow-[inset_0_-2px_0_var(--color-plum)]">
          <Icon name="search" size={18} className="text-muted flex-shrink-0" />
          <input
            ref={inputRef}
            className="flex-1 min-w-0 bg-transparent border-none outline-none font-body text-[17px] font-normal text-ink placeholder:text-muted placeholder:font-light [&::-webkit-search-cancel-button]:appearance-none"
            type="search"
            enterKeyHint="search"
            placeholder="دنبال چه محصولی می‌گردید؟"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit(query)}
            aria-label="جست‌وجو در محصولات"
          />
          {/* Text label, so it can't be mistaken for the close button beside it */}
          {query && (
            <button
              className="shrink-0 min-h-11 px-2 text-[13.5px] text-muted transition-colors duration-[var(--dur-fast)] hover:text-plum"
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
            >
              پاک کردن
            </button>
          )}
          <button
            className="flex items-center justify-center w-11 h-11 -me-2 text-ink-2 rounded-full transition-colors duration-[var(--dur-fast)] hover:text-ink hover:bg-bg-2 flex-shrink-0"
            onClick={close}
            aria-label="بستن جست‌وجو"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {status}
        </p>

        {/* Results */}
        <div className="overflow-y-auto overscroll-contain max-h-[72vh] pb-2">
          {showRecents ? (
            <>
              {recentSearches.length > 0 ? (
                <>
                  <div className="flex items-center justify-between px-6 py-3.5 pt-[14px] label-fa">
                    <h2 id="search-recent" className="m-0 text-[inherit] font-[inherit]">
                      جست‌وجوهای اخیر
                    </h2>
                    <button
                      className="inline-flex items-center min-h-11 px-1 -me-1 font-body text-[13px] text-muted transition-colors duration-[var(--dur-fast)] hover:text-plum"
                      onClick={clearRecent}
                    >
                      پاک کردن همه
                    </button>
                  </div>
                  <ul aria-labelledby="search-recent" className="m-0 p-0 list-none">
                    {recentSearches.map((r) => (
                      <li
                        key={r}
                        className={`flex items-center gap-2 ps-6 pe-4 border-b border-rule h-[52px] transition-colors duration-[var(--dur-fast)] ${rowHover} last:border-b-0`}
                      >
                        <button
                          className="flex-1 self-stretch flex items-center gap-2.5 text-[15px] text-ink-2 text-start"
                          onClick={() => {
                            setQuery(r)
                            handleSubmit(r)
                          }}
                        >
                          <Icon
                            name="clock"
                            size={14}
                            className="text-muted opacity-70 flex-shrink-0"
                          />
                          <span>{r}</span>
                        </button>
                        <button
                          className="w-11 h-11 rounded-full flex items-center justify-center text-muted hover:text-ink hover:bg-plate transition-colors duration-[var(--dur-fast)] flex-shrink-0"
                          onClick={() => removeRecent(r)}
                          aria-label={`حذف «${r}» از جست‌وجوهای اخیر`}
                        >
                          <Icon name="close" size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              {shortcuts}
            </>
          ) : hasResults ? (
            <>
              {results.categories.length > 0 && (
                <>
                  <h2 id="search-cats" className="m-0 px-6 pt-4 pb-2 label-fa font-medium">
                    دسته‌بندی‌ها
                  </h2>
                  <ul aria-labelledby="search-cats" className="m-0 p-0 list-none">
                    {results.categories.map((c) => (
                      <li key={c.id} className="border-b border-rule last:border-b-0">
                        <a
                          href={`/category/${c.id}`}
                          className={`flex items-center gap-3 w-full px-6 min-h-12 text-start text-[15px] text-ink-2 transition-colors duration-[var(--dur-fast)] ${rowHover} hover:text-ink`}
                          onClick={() => {
                            commit(query)
                            close()
                          }}
                        >
                          <Icon name="folder" size={16} className="text-muted flex-shrink-0" />
                          <span className="flex-1">{highlight(c.fa)}</span>
                          <Icon
                            name="chevron-left"
                            size={12}
                            className="text-muted flex-shrink-0"
                          />
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {results.products.length > 0 && (
                <>
                  <h2 id="search-products" className="m-0 px-6 pt-4 pb-2 label-fa font-medium">
                    محصولات
                  </h2>
                  <ul aria-labelledby="search-products" className="m-0 p-0 list-none">
                    {results.products.map((p) => (
                      <li key={p.id} className="border-b border-rule last:border-b-0">
                        <a
                          href={`/product/${p.slug ?? p.id}`}
                          className={`flex items-center gap-3.5 w-full px-6 py-2.5 min-h-[64px] text-start transition-colors duration-[var(--dur-fast)] ${rowHover}`}
                          onClick={() => {
                            commit(query)
                            close()
                          }}
                        >
                          <div className="w-11 h-11 bg-bg-2 rounded-[var(--radius-sm)] flex items-center justify-center flex-shrink-0 overflow-hidden text-ink [&>svg]:w-[80%] [&>svg]:h-auto">
                            {p.imageUrl ? (
                              <img
                                src={imgUrl(p.imageUrl, 88, 88)}
                                alt=""
                                width={44}
                                height={44}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Illustration name={p.illus} />
                            )}
                          </div>
                          {/* Names describe the piece, so they wrap to two lines; the price sits
                          under the name, as on cards. */}
                          <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                            <span className="text-[15px] text-ink leading-[1.55] line-clamp-2">
                              {highlight(p.fa)}
                            </span>
                            {isSoldOut(p) ? (
                              <span className="text-[13px] text-muted">ناموجود</span>
                            ) : (
                              <span className="font-heading text-[13.5px] text-ink-2 [font-feature-settings:'tnum']">
                                {formatToman(p.price)}
                              </span>
                            )}
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <button
                className={`flex items-center justify-between w-full px-6 py-4 min-h-[52px] text-[14.5px] font-medium text-plum border-t border-rule transition-colors duration-[var(--dur-fast)] font-body ${rowHover}`}
                onClick={() => handleSubmit(query)}
              >
                <span>همه‌ی نتایج برای «{query}»</span>
                <Icon name="arrow-left" size={14} />
              </button>
            </>
          ) : searching ? (
            <p className="py-12 px-6 text-center text-[15px] text-muted m-0" aria-hidden="true">
              در حال جست‌وجو…
            </p>
          ) : failed ? (
            <LoadError what="نتایج جست‌وجو" onRetry={() => setQuery(query)} />
          ) : (
            <>
              <div className="pt-10 pb-4 px-6 text-center flex flex-col items-center gap-3">
                <div className="w-[100px] h-[100px] text-muted opacity-50 [&>svg]:w-full [&>svg]:h-auto">
                  <Illustration name="SearchEmpty" />
                </div>
                <p className="text-[15px] text-ink-2 m-0">نتیجه‌ای برای «{query}» پیدا نشد.</p>
                {/* /category/new lists every piece, newest first: the store's all-products page. */}
                <a
                  href="/category/new"
                  className="inline-flex items-center gap-1.5 min-h-11 text-[14.5px] font-medium text-plum hover:underline underline-offset-4"
                  onClick={(e) => {
                    e.preventDefault()
                    close()
                    navigate('/category/new')
                  }}
                >
                  دیدن همه‌ی محصولات
                  <Icon name="arrow-left" size={14} />
                </a>
              </div>
              {shortcuts}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default SearchOverlay
