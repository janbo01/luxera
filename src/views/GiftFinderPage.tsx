import { useCallback, useEffect, useMemo, useState, type FC } from 'react'
import { usePageMeta } from '../hooks/usePageMeta'
import PageHeader from '../components/shared/PageHeader'
import ProductCard from '../components/product/ProductCard'
import Icon from '../components/icons/Icon'
import LoadError from '../components/shared/LoadError'
import { BTN_GHOST_CLS } from '../components/ui/Button'
import { useCartStore } from '../store/cartStore'
import { CATEGORIES } from '../data/categories'
import { listCategories, listProducts, adaptProduct, type ApiProduct } from '../api/product'
import { formatToman, toFa } from '../utils/format'
import { isRedTone } from '../utils/colorSwatch'
import { GIFT_WRAP_PRICE } from '../data/checkout'
import { deadlineLine, occasionDeadline, type OccasionId } from '../data/occasions'
import { PRICE_BUCKETS, inBucket } from '../data/priceBuckets'
import type { Product } from '../types'

interface Option {
  id: string
  label: string
}

/** `only`: show nothing outside these categories (men's pieces aren't padded with women's). */
const RECIPIENTS: (Option & { cats: string[]; only?: boolean })[] = [
  { id: 'self', label: 'خودم', cats: [] },
  { id: 'mother', label: 'مادر', cats: ['necklaces', 'bracelets', 'sets'] },
  { id: 'partner', label: 'همسر یا پارتنر', cats: ['necklaces', 'earrings', 'sets'] },
  { id: 'friend', label: 'دوست یا خواهر', cats: ['bracelets', 'rings', 'earrings'] },
  { id: 'bride', label: 'عروس', cats: ['bridal', 'sets'] },
]

/** `cats` and `red` lift matching pieces to the top; `greeting` seeds the gift card. */
const OCCASIONS: (Option & {
  cats?: string[]
  red?: boolean
  greeting?: string
  deadline?: OccasionId
})[] = [
  { id: 'birthday', label: 'تولد', greeting: 'تولدت مبارک' },
  { id: 'anniversary', label: 'سالگرد', cats: ['sets'], greeting: 'سالگردمان مبارک' },
  { id: 'yalda', label: 'یلدا', red: true, greeting: 'یلدات مبارک', deadline: 'yalda' },
  { id: 'nowruz', label: 'نوروز', greeting: 'نوروزت پیروز', deadline: 'nowruz' },
  { id: 'mothers-day', label: 'روز مادر', cats: ['necklaces', 'sets'], greeting: 'روزت مبارک' },
  { id: 'none', label: 'بدون مناسبت' },
]

const BUDGETS = PRICE_BUCKETS
const RESULT_LIMIT = 12

const KEYS = ['for', 'occasion', 'budget'] as const
type Key = (typeof KEYS)[number]
type Answers = Record<Key, string>

function readAnswers(search: string): Answers {
  const q = new URLSearchParams(search)
  return {
    for: RECIPIENTS.some((o) => o.id === q.get('for')) ? q.get('for')! : '',
    occasion: OCCASIONS.some((o) => o.id === q.get('occasion')) ? q.get('occasion')! : '',
    budget: BUDGETS.some((o) => o.id === q.get('budget')) ? q.get('budget')! : '',
  }
}

const Group: FC<{
  title: string
  step: number
  options: Option[]
  value: string
  onChange: (id: string) => void
}> = ({ title, step, options, value, onChange }) => (
  <fieldset className="border-0 p-0 m-0 min-w-0">
    <legend className="font-heading font-semibold text-[18px] mb-3 flex items-center gap-2.5">
      <span className="w-7 h-7 rounded-full bg-ink text-bg grid place-items-center text-[13px] font-body">
        {toFa(step)}
      </span>
      {title}
    </legend>
    {/* Toggle buttons, not radios: every answer is optional and a second tap clears it,
        which a radio group can't do. The fieldset's legend names the group. */}
    {/* One question at a time, so the options can wrap on phones too. */}
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(value === o.id ? '' : o.id)}
          className={`shrink-0 whitespace-nowrap min-h-11 px-5 rounded-full text-[14px] cursor-pointer transition-colors duration-[var(--dur-fast)] ${value === o.id ? 'bg-ink text-bg' : 'bg-surface ring-1 ring-inset ring-rule text-ink-2 hover:ring-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  </fieldset>
)

interface GiftFinderPageProps {
  /** The request's query string from SSR, so a shared link renders its answers on the server. */
  search?: string
  /** The product pool and API categories fetched during SSR (fetchGiftData in lib/ssr.ts), so
   *  the first paint already shows the recommendations. Missing → fetched after hydration. */
  initialData?: {
    products: Partial<ApiProduct>[]
    categories: { id: string; name: string }[]
  } | null
}

function adaptPool(items: Partial<ApiProduct>[]): Product[] {
  return items.filter((p) => p.stock_count !== 0).map((p) => adaptProduct(p as ApiProduct))
}

function catIdMap(cats: { id: string; name: string }[]): Record<string, string> {
  const byName = new Map(cats.map((c) => [c.name, c.id]))
  const map: Record<string, string> = {}
  for (const c of CATEGORIES) {
    const id = byName.get(c.fa)
    if (id) map[c.id] = id
  }
  return map
}

const GiftFinderPage: FC<GiftFinderPageProps> = ({ search = '', initialData }) => {
  usePageMeta({
    title: 'راهنمای انتخاب هدیه',
    description:
      'برای تولد، سالگرد یا حتی بدون مناسبت، از بین زیورآلات لوکسرا هدیه‌ای متناسب با بودجه‌تان پیدا کنید.',
    canonical: '/gift',
  })
  const addItem = useCartStore((s) => s.addItem)
  const giftWrapOn = useCartStore((s) => s.gift.wrap)
  const setGift = useCartStore((s) => s.setGift)
  const [answers, setAnswers] = useState<Answers>(() => readAnswers(search))
  // One question at a time. A shared link with answers opens on the last step, so its
  // choices are all one tap back and the results sit right under it.
  const [step, setStep] = useState(() => {
    const a = readAnswers(search)
    return a.for || a.occasion || a.budget ? 2 : 0
  })
  const seeded = !!initialData?.products.length
  const [pool, setPool] = useState<Product[]>(() =>
    seeded ? adaptPool(initialData!.products) : [],
  )
  const [catIdBySlug, setCatIdBySlug] = useState<Record<string, string>>(() =>
    seeded ? catIdMap(initialData!.categories) : {},
  )
  const [loading, setLoading] = useState(!seeded)
  const [failed, setFailed] = useState(false)
  // 0 = the server's pool; a retry bumps it and fetches in the browser.
  const [reloadKey, setReloadKey] = useState(0)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (seeded && reloadKey === 0) return
    let cancelled = false
    void Promise.all([listProducts({ limit: 120 }), listCategories()])
      .then(([{ items }, cats]) => {
        if (cancelled) return
        setPool(adaptPool(items))
        setCatIdBySlug(catIdMap(cats))
        setFailed(false)
      })
      .catch(() => !cancelled && setFailed(true))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
    // `seeded` is fixed for the page's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey])

  const retry = () => {
    setLoading(true)
    setFailed(false)
    setReloadKey((k) => k + 1)
  }

  const set = useCallback((key: Key, value: string) => {
    setAnswers((prev) => {
      const next = { ...prev, [key]: value }
      const q = new URLSearchParams()
      KEYS.forEach((k) => next[k] && q.set(k, next[k]))
      const qs = q.toString()
      window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname)
      return next
    })
    setCopied(false)
  }, [])

  const touched = KEYS.some((k) => answers[k])

  const matches = useMemo(() => {
    const budget = BUDGETS.find((b) => b.id === answers.budget)
    const recipient = RECIPIENTS.find((r) => r.id === answers.for)
    const occasion = OCCASIONS.find((o) => o.id === answers.occasion)
    const ids = (slugs?: string[]) =>
      new Set((slugs ?? []).map((s) => catIdBySlug[s]).filter(Boolean))
    const preferred = ids(recipient?.cats)
    const occasionCats = ids(occasion?.cats)
    const mens = ids(['mens'])

    let list = pool.filter((p) => !budget || inBucket(p.price, budget))
    if (recipient?.only) list = list.filter((p) => preferred.has(p.catId))
    else if (recipient && recipient.id !== 'self') list = list.filter((p) => !mens.has(p.catId))

    // Stable ranking: recipient's categories, then the occasion's colour or categories.
    const score = (p: Product) =>
      (preferred.has(p.catId) ? 2 : 0) +
      (occasionCats.has(p.catId) ? 1 : 0) +
      (occasion?.red && p.colors?.some((c) => isRedTone(c.name, c.hex)) ? 1.5 : 0)
    return list
      .map((p, i) => ({ p, i, s: score(p) }))
      .sort((a, b) => b.s - a.s || a.i - b.i)
      .map((x) => x.p)
  }, [pool, answers.budget, answers.for, answers.occasion, catIdBySlug])
  const results = matches.slice(0, RESULT_LIMIT)

  // A band with nothing in stock isn't offered (unless a shared link already picked it).
  const budgets = useMemo(
    () =>
      loading || failed
        ? BUDGETS
        : BUDGETS.filter((b) => b.id === answers.budget || pool.some((p) => inBucket(p.price, b))),
    [loading, failed, pool, answers.budget],
  )

  // More than fit here: continue in the category these answers point at, same budget.
  const seeAll = useMemo(() => {
    if (matches.length <= RESULT_LIMIT) return null
    const recipient = RECIPIENTS.find((r) => r.id === answers.for)
    const occasion = OCCASIONS.find((o) => o.id === answers.occasion)
    const slug = recipient?.cats[0] ?? occasion?.cats?.[0] ?? 'new'
    const cat = CATEGORIES.find((c) => c.id === slug)
    const q = answers.budget ? `?budget=${answers.budget}` : ''
    return {
      href: `/category/${slug}${q}`,
      label: cat ? `دیدن دسته‌ی «${cat.fa}»` : 'دیدن تازه‌ترین مدل‌ها',
    }
  }, [matches.length, answers.for, answers.occasion, answers.budget])

  const occasion = OCCASIONS.find((o) => o.id === answers.occasion)
  const deadline = useMemo(() => {
    const d = occasion?.deadline ? occasionDeadline(occasion.deadline) : null
    return d ? deadlineLine(d) : null
  }, [occasion])

  // Bought here for someone else: after an add, offer gift wrap (a paid extra, so never switched
  // on by itself). Choosing it seeds the card with the occasion's greeting; both stay editable
  // in the cart and at checkout.
  const giftReady = answers.for !== '' && answers.for !== 'self'
  const [lastAddedName, setLastAddedName] = useState('')
  const handleAdd = useCallback(
    (p: Product) => {
      addItem(p)
      if (giftReady) setLastAddedName(p.fa)
    },
    [addItem, giftReady],
  )
  const addWrap = () => {
    const { gift } = useCartStore.getState()
    setGift({ wrap: true, message: gift.message || occasion?.greeting || '' })
  }

  const headline = useMemo(() => {
    const r = RECIPIENTS.find((x) => x.id === answers.for)
    const o = OCCASIONS.find((x) => x.id === answers.occasion)
    const b = BUDGETS.find((x) => x.id === answers.budget)
    const parts = [
      r && r.id !== 'self' ? `برای ${r.label}` : r ? 'برای خودتان' : '',
      o && o.id !== 'none' ? `به مناسبت ${o.label}` : '',
      b ? `${b.label} تومان` : '',
    ].filter(Boolean)
    return parts.join('، ')
  }, [answers])

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
    } catch {
      window.prompt?.('لینک را کپی کنید', window.location.href)
    }
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'راهنمای هدیه' }]}
        title="راهنمای انتخاب هدیه"
        description="لازم نیست به هر سه سؤال پاسخ دهید. برای برداشتن یک انتخاب، دوباره روی همان گزینه بزنید."
      />
      <div className="max-w-[var(--maxw)] mx-auto px-[var(--pad)] pb-[clamp(56px,7vw,96px)]">
        {/* One question per step with a progress bar. Every answer stays optional and the
            results below update with each tap, so «بعدی» never blocks anything. */}
        <section
          aria-labelledby="gift-step-label"
          className="max-w-[760px] mx-auto bg-surface ring-1 ring-rule rounded-[var(--radius-xl)] p-[clamp(20px,4vw,36px)] mb-10 max-md:mb-16"
        >
          <div className="flex items-center gap-3 mb-6">
            <div
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={3}
              aria-valuenow={step + 1}
              aria-label="پیشرفت راهنما"
              className="flex-1 grid grid-cols-3 gap-1.5"
            >
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-colors duration-[var(--dur-panel)] ${i <= step ? 'bg-plum' : 'bg-plate'}`}
                />
              ))}
            </div>
            <span id="gift-step-label" className="text-[13px] text-muted shrink-0">
              مرحله‌ی {toFa(step + 1)} از ۳
            </span>
          </div>
          {step === 0 && (
            <Group
              step={1}
              title="هدیه برای چه کسی است؟"
              options={RECIPIENTS}
              value={answers.for}
              onChange={(v) => set('for', v)}
            />
          )}
          {step === 1 && (
            <Group
              step={2}
              title="برای کدام مناسبت؟"
              options={OCCASIONS}
              value={answers.occasion}
              onChange={(v) => set('occasion', v)}
            />
          )}
          {step === 2 && (
            <Group
              step={3}
              title="چند تومان برای هدیه در نظر دارید؟"
              options={budgets}
              value={answers.budget}
              onChange={(v) => set('budget', v)}
            />
          )}
          <div className="flex items-center justify-between gap-3 mt-7">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-1.5 min-h-11 px-2 text-[14px] text-ink-2 hover:text-ink cursor-pointer"
              >
                <Icon name="chevron-right" size={14} />
                مرحله‌ی قبل
              </button>
            ) : (
              <span />
            )}
            {step < 2 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="min-h-12 px-8 rounded-full bg-plum text-bg text-[15px] font-medium cursor-pointer hover:bg-plum-dark"
              >
                بعدی
              </button>
            ) : (
              <a
                href="#gift-results"
                className="inline-flex items-center min-h-12 px-8 rounded-full bg-plum text-bg text-[15px] font-medium hover:bg-plum-dark"
              >
                دیدن پیشنهادها
              </a>
            )}
          </div>
        </section>

        {/* Phones: the results sit below three questions, so offer a jump to them. */}
        {touched && !loading && results.length > 0 && (
          <div className="md:hidden sticky bottom-[calc(var(--nav-bar)+12px)] z-20 flex justify-center pointer-events-none -mt-4 mb-4">
            <a
              href="#gift-results"
              className="pointer-events-auto inline-flex items-center gap-2 min-h-12 px-6 rounded-full bg-ink text-bg text-[14px] font-medium shadow-[var(--shadow-lift)]"
            >
              نمایش {toFa(results.length)} پیشنهاد
              <Icon name="chevron-down" size={14} />
            </a>
          </div>
        )}

        <section id="gift-results" className="pt-10 scroll-mt-24" aria-labelledby="gift-results-h">
          <div className="flex items-end justify-between gap-4 flex-wrap mb-8">
            <div className="min-w-0">
              <h2 id="gift-results-h" className="t-h2 m-0">
                {touched ? 'پیشنهادهایی برای شما' : 'پیشنهادهای هدیه'}
              </h2>
              {headline && <p className="m-0 mt-1.5 text-muted text-[14px]">{headline}</p>}
              {/* The only live part: one short line per change instead of the whole grid. */}
              <p className="m-0 mt-1.5 text-[13.5px] text-ink-2" aria-live="polite">
                {touched && !loading && !failed && results.length > 0
                  ? matches.length > RESULT_LIMIT
                    ? `${toFa(results.length)} مدل از ${toFa(matches.length)} مدل`
                    : `${toFa(results.length)} پیشنهاد`
                  : ''}
              </p>
              {deadline && (
                <p className="m-0 mt-2 text-[13.5px] text-copper-dark flex items-center gap-1.5">
                  <Icon name="truck" size={14} />
                  {deadline}
                </p>
              )}
              {/* Opt-in gift wrap, offered once something for someone else is in the cart. */}
              <div role="status" className="empty:hidden">
                {giftReady && lastAddedName && (
                  <div className="mt-3 flex items-center gap-x-3 gap-y-2 flex-wrap p-3 ps-4 rounded-[var(--radius)] bg-surface ring-1 ring-inset ring-rule text-[13.5px] text-ink-2">
                    <Icon name="gift" size={15} className="text-copper-dark shrink-0" />
                    {giftWrapOn ? (
                      <>
                        <span className="min-w-0 flex-1">
                          بسته‌بندی هدیه به سفارش شما اضافه شده است. می‌توانید متن کارت را در سبد
                          خرید تغییر دهید.
                        </span>
                        <button
                          type="button"
                          onClick={() => setGift({ wrap: false })}
                          className="min-h-11 px-3 rounded-full text-[13px] text-plum cursor-pointer hover:text-ink"
                        >
                          حذف بسته‌بندی
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="min-w-0 flex-1">
                          {`«${lastAddedName}» به سبد خرید اضافه شد. بسته‌بندی هدیه هم می‌خواهید؟ (${formatToman(GIFT_WRAP_PRICE)})`}
                        </span>
                        <button
                          type="button"
                          onClick={addWrap}
                          className="min-h-11 px-4 rounded-full bg-ink text-bg text-[13px] font-medium cursor-pointer"
                        >
                          افزودن بسته‌بندی
                        </button>
                        <button
                          type="button"
                          onClick={() => setLastAddedName('')}
                          className="min-h-11 px-3 rounded-full text-[13px] text-muted cursor-pointer hover:text-ink"
                        >
                          نه، ممنون
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
            {touched && (
              <button
                type="button"
                onClick={() => {
                  KEYS.forEach((k) => set(k, ''))
                  setStep(0)
                }}
                className="ms-auto inline-flex items-center gap-2 min-h-11 px-4 rounded-full ring-1 ring-inset ring-rule bg-surface text-[13.5px] text-ink-2 cursor-pointer hover:ring-ink"
              >
                <Icon name="refresh" size={14} />
                شروع دوباره
              </button>
            )}
            {touched && !loading && results.length > 0 && (
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center gap-2 min-h-11 px-4 rounded-full ring-1 ring-inset ring-rule bg-surface text-[13.5px] text-ink-2 cursor-pointer hover:ring-ink"
              >
                <Icon name={copied ? 'check' : 'link'} size={14} />
                {copied ? 'لینک کپی شد' : 'کپی لینک این پیشنهادها'}
              </button>
            )}
          </div>

          {loading ? (
            <div className="products-grid" aria-busy="true">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-square bg-plate rounded-[var(--radius)]" />
                  <div className="h-4 bg-plate rounded w-4/5 mt-3.5" />
                </div>
              ))}
            </div>
          ) : failed ? (
            <LoadError what="پیشنهادها" onRetry={retry} />
          ) : results.length > 0 ? (
            <>
              <div className="products-grid">
                {results.map((p, i) => (
                  <ProductCard key={p.id} product={p} onAdd={handleAdd} priority={i < 4} />
                ))}
              </div>
              {seeAll && (
                <div className="mt-10 flex justify-center">
                  <a href={seeAll.href} className={BTN_GHOST_CLS}>
                    {seeAll.label}
                    <Icon name="arrow-left" size={16} />
                  </a>
                </div>
              )}
            </>
          ) : (
            <div className="p-8 bg-surface rounded-[var(--radius)] border border-rule text-center">
              <p className="m-0 mb-4 text-ink-2">
                {answers.budget
                  ? 'با این بودجه مدلی پیدا نشد. بازه‌ی دیگری را انتخاب کنید یا همه‌ی قیمت‌ها را ببینید.'
                  : touched
                    ? 'با این انتخاب‌ها مدلی پیدا نشد. یکی از پاسخ‌ها را تغییر دهید.'
                    : 'فعلاً مدلی برای پیشنهاد نداریم.'}
              </p>
              {answers.budget && (
                <button
                  type="button"
                  className="min-h-11 px-5 rounded-full border border-ink text-ink cursor-pointer"
                  onClick={() => set('budget', '')}
                >
                  دیدن همه‌ی قیمت‌ها
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </>
  )
}

export default GiftFinderPage
