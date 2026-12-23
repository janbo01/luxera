import { useState, useEffect, useTransition, useMemo, useRef, type FC } from 'react'
import { usePageMeta } from '../hooks/usePageMeta'
import { BLOG_AUTHOR } from '../data/authors'
import type { ServerInitialData } from '../context/initialData'
import { getBlogPostBySlug, getBlogPosts, type ApiBlogPost } from '../api/blog'
import Icon from '../components/icons/Icon'
import ViewAllLink from '../components/shared/ViewAllLink'
import LoadError from '../components/shared/LoadError'
import Breadcrumb from '../components/shared/Breadcrumb'
import { BTN_CLS } from '../components/ui/Button'
import { imgSet } from '../utils/cdnImage'
import { toFa } from '../utils/format'
import { CATEGORIES } from '../data/categories'
import { DELIVERY_PROMISE } from '../data/shipping'
import { CATEGORY_HEADINGS } from '../data/storeCopy'

declare global {
  interface Window {
    __BLOG_POST_INITIAL__?: ApiBlogPost
  }
}

function getInitialPost(
  slug: string | undefined,
  serverPost: ApiBlogPost | undefined,
): ApiBlogPost | null {
  if (!slug) return null
  if (serverPost?.slug === slug) return serverPost
  if (typeof window !== 'undefined' && window.__BLOG_POST_INITIAL__?.slug === slug) {
    return window.__BLOG_POST_INITIAL__
  }
  return null
}

// Server (UTC) and browser must print the same day, or hydration mismatches.
function formatFaDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fa-IR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Tehran',
  })
}

/** Gives every h2 in the article an id and lists them, for the table of contents. Plain string
 *  work so the server and the browser produce the same markup. */
function withHeadingIds(body: string): { html: string; toc: { id: string; text: string }[] } {
  const toc: { id: string; text: string }[] = []
  const html = body.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/gi, (_, attrs: string, inner: string) => {
    const existing = /\bid\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1]
    const id = existing ?? `section-${toc.length + 1}`
    const text = inner
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .trim()
    if (text) toc.push({ id, text })
    return existing ? `<h2${attrs}>${inner}</h2>` : `<h2${attrs} id="${id}">${inner}</h2>`
  })
  return { html, toc }
}

const BODY_IMG = {
  widths: [480, 720, 960, 1440],
  // The article column is 780px less its side padding; phones get the full width less 40px.
  sizes: '(max-width: 780px) calc(100vw - 40px), 700px',
}

const attrOf = (attrs: string, name: string) =>
  new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(attrs)

/** CMS images arrive as bare <img src>: full-size originals, all fetched on load. Gives each
 *  one lazy loading, async decoding and — when the image host can be resized — a srcset, so a
 *  phone downloads a picture sized to the column. Plain string work, like withHeadingIds, so
 *  server and browser produce the same markup. Width/height stay whatever the CMS wrote. */
function withBodyImages(html: string): string {
  return html.replace(/<img\b([^>]*?)\s*\/?>/gi, (_, attrs: string) => {
    let extra = ''
    if (!attrOf(attrs, 'loading')) extra += ' loading="lazy"'
    if (!attrOf(attrs, 'decoding')) extra += ' decoding="async"'
    const srcMatch = attrOf(attrs, 'src')
    const src = (srcMatch?.[1] ?? srcMatch?.[2] ?? '').replace(/&amp;/g, '&')
    if (src && !attrOf(attrs, 'srcset')) {
      const set = imgSet(src, BODY_IMG)
      if (set.srcSet && set.sizes) {
        const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
        attrs = attrs.replace(srcMatch![0], ` src="${esc(set.src)}"`)
        extra += ` srcset="${esc(set.srcSet)}" sizes="${esc(set.sizes)}"`
      }
    }
    return `<img${attrs}${extra}>`
  })
}

/** Words that tie an article to a category; the specific ones (bridal, men's) are tried first. */
const CATEGORY_WORDS: [slug: string, words: string[]][] = [
  ['bridal', ['عروس', 'نامزدی']],
  ['mens', ['مردانه']],
  ['necklaces', ['گردنبند', 'گردن‌آویز', 'آویز']],
  ['bracelets', ['دستبند', 'النگو']],
  ['rings', ['انگشتر']],
  ['earrings', ['گوشواره']],
  ['sets', ['ست جواهر', 'سرویس']],
]

/** The category an article is about, read from its title and keywords; «new» when unclear. */
function articleCategory(post: ApiBlogPost) {
  const text = `${post.title} ${post.seo_keywords ?? ''}`
  const slug = CATEGORY_WORDS.find(([, words]) => words.some((w) => text.includes(w)))?.[0]
  return CATEGORIES.find((c) => c.id === (slug ?? 'new'))!
}

interface BlogDetailPageProps {
  slug: string
  initialData?: ServerInitialData
}

const BlogDetailPage: FC<BlogDetailPageProps> = ({ slug, initialData }) => {
  const { blogPost: serverPost } = initialData ?? {}

  const [post, setPost] = useState<ApiBlogPost | null>(() => getInitialPost(slug, serverPost))
  // 'missing' = the API said 404; 'failed' = anything else, which a retry may fix.
  const [error, setError] = useState<'' | 'missing' | 'failed'>('')
  const [reload, setReload] = useState(0)
  const [isPending, startTransition] = useTransition()
  const progressBarRef = useRef<HTMLDivElement>(null)

  // ~200 Persian words per minute; strip tags so markup doesn't count.
  const readMinutes = useMemo(() => {
    if (!post?.body) return 0
    const words = post.body
      .replace(/<[^>]+>/g, ' ')
      .split(/\s+/)
      .filter(Boolean).length
    return Math.max(1, Math.round(words / 200))
  }, [post])

  const [morePosts, setMorePosts] = useState<ApiBlogPost[]>([])
  useEffect(() => {
    const currentSlug = post?.slug
    if (!currentSlug) return
    let cancelled = false
    getBlogPosts(1, 4)
      .then((res) => {
        if (!cancelled) setMorePosts(res.posts.filter((p) => p.slug !== currentSlug).slice(0, 3))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [post?.slug])

  const date = useMemo(() => (post?.published_at ? formatFaDate(post.published_at) : null), [post])
  const article = useMemo(() => (post ? withHeadingIds(withBodyImages(post.body)) : null), [post])
  const shopCategory = useMemo(() => (post ? articleCategory(post) : null), [post])
  // Shown only when the post was revised on a later day than it was published.
  const updatedDate = useMemo(() => {
    if (!post?.published_at || !post.updated_at) return null
    const updated = formatFaDate(post.updated_at)
    return updated !== date ? updated : null
  }, [post, date])

  usePageMeta({
    title: post ? post.seo_title || post.title : 'در حال بارگذاری...',
    description: post?.seo_description || post?.excerpt,
    keywords: post?.seo_keywords,
    canonical: slug ? `/blog/${slug}` : undefined,
    ogImage: post?.featured_image_url ?? undefined,
    ogType: 'article',
  })

  useEffect(() => {
    if (post?.slug === slug || !slug) return
    startTransition(async () => {
      setPost(null)
      setError('')
      try {
        const data = await getBlogPostBySlug(slug)
        setPost(data)
      } catch (e) {
        setError((e as { status?: number })?.status === 404 ? 'missing' : 'failed')
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, reload]) // post?.slug intentionally excluded — checked as early-exit guard only

  // Reading progress bar — updates DOM directly to avoid re-renders on scroll
  useEffect(() => {
    if (!post) return
    const update = () => {
      const el = document.documentElement
      const h = el.scrollHeight - el.clientHeight
      const p = h > 0 ? window.scrollY / h : 0
      if (progressBarRef.current) progressBarRef.current.style.transform = `scaleX(${p})`
    }
    window.addEventListener('scroll', update, { passive: true })
    update()
    return () => window.removeEventListener('scroll', update)
  }, [post])

  const loading = isPending && !post

  if (loading) {
    return (
      <div className="max-w-[780px] mx-auto px-[clamp(20px,4vw,56px)] pb-[100px] pt-16 animate-pulse">
        <div className="h-3 bg-plate w-40 rounded mb-8" />
        <div className="flex items-center gap-3 mb-6">
          <div className="h-px w-8 bg-plate" />
          <div className="h-3 bg-plate w-28 rounded" />
        </div>
        <div className="h-11 bg-plate w-5/6 rounded mb-3" />
        <div className="h-11 bg-plate w-2/3 rounded mb-8" />
        <div className="h-4 bg-plate w-full rounded mb-2" />
        <div className="h-4 bg-plate w-11/12 rounded mb-12" />
        <div className="aspect-[16/9] bg-plate mb-12" />
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-4 bg-plate rounded mb-3"
            style={{ width: i === 7 ? '55%' : '100%' }}
          />
        ))}
      </div>
    )
  }

  if (error === 'failed') {
    return (
      <div className="max-w-[780px] mx-auto px-[var(--pad)] py-20">
        <h1 className="sr-only">مجله‌ی لوکسرا</h1>
        <LoadError what="مقاله" onRetry={() => setReload((n) => n + 1)} />
      </div>
    )
  }

  if (error || !post) {
    return (
      <div className="max-w-[780px] mx-auto px-[clamp(20px,4vw,56px)] pb-[100px] pt-20 text-center">
        <p
          className="font-heading font-bold leading-none mb-6 select-none"
          style={{
            fontSize: 'clamp(80px, 14vw, 140px)',
            color: 'var(--color-plum)',
            opacity: 0.12,
          }}
          aria-hidden="true"
        >
          404
        </p>
        <h1 className="t-h2 text-ink mb-4">مقاله یافت نشد</h1>
        <p className="text-ink-2 mb-10 text-[15px] leading-[1.8]">
          مقاله‌ای با این آدرس منتشر نشده یا حذف شده است.
        </p>
        <a
          href="/blog"
          className="inline-flex items-center gap-2.5 text-sm text-plum border-b border-plum/25 hover:border-plum transition-colors pb-0.5"
        >
          <Icon name="arrow-right" size={14} strokeWidth={1.8} />
          بازگشت به مجله
        </a>
      </div>
    )
  }

  return (
    <>
      {/* Reading progress bar — anchored right in RTL, grows leftward */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        className="fixed top-0 inset-x-0 h-[2px] bg-plum z-[var(--z-nav)] pointer-events-none origin-right"
        style={{ transform: 'scaleX(0)' }}
      />

      <div className="max-w-[780px] mx-auto px-[clamp(20px,4vw,56px)] pb-[100px]">
        <Breadcrumb
          className="py-3"
          items={[
            { label: 'خانه', to: '/' },
            { label: 'مجله', to: '/blog' },
            { label: post.title },
          ]}
        />

        {/* Article header */}
        <header className="mb-10 pb-10 border-b border-rule">
          <div className="flex items-center flex-wrap gap-x-5 gap-y-2 mb-6 text-[12.5px] text-muted">
            <span className="kicker">مجله‌ی لوکسرا</span>
            {BLOG_AUTHOR && (
              <span className="text-ink-2">
                نوشته‌ی <a href={BLOG_AUTHOR.url}>{BLOG_AUTHOR.name}</a>، {BLOG_AUTHOR.jobTitle}
              </span>
            )}
            {date !== null && (
              <time dateTime={post.published_at ?? undefined} className="text-ink-2">
                {date}
              </time>
            )}
            {updatedDate !== null && (
              <span>
                به‌روزرسانی <time dateTime={post.updated_at}>{updatedDate}</time>
              </span>
            )}
            {readMinutes > 0 && <span>{toFa(readMinutes)} دقیقه مطالعه</span>}
          </div>
          <h1 className="t-display text-ink mb-5">{post.title}</h1>
          {post.excerpt && (
            <p className="text-[17px] leading-[1.95] text-ink-2 max-w-[58ch]">{post.excerpt}</p>
          )}
        </header>

        {/* Featured image */}
        {post.featured_image_url && (
          <figure className="mb-12 overflow-hidden rounded-[var(--radius-lg)] ring-1 ring-rule shadow-[var(--shadow-lift)] md:-mx-[min(8vw,120px)]">
            <img
              {...imgSet(post.featured_image_url, {
                widths: [480, 640, 720, 960, 1280],
                ratio: 16 / 9,
                sizes: '(max-width: 900px) calc(100vw - 40px), 820px',
              })}
              alt={post.title}
              width={1280}
              height={720}
              className="w-full aspect-[16/9] object-cover"
              fetchPriority="high"
              decoding="async"
            />
          </figure>
        )}

        {article && article.toc.length >= 3 && (
          <nav
            aria-labelledby="toc-title"
            className="mb-12 rounded-[var(--radius)] bg-surface ring-1 ring-inset ring-rule px-5 py-4 sm:px-6"
          >
            <h2 id="toc-title" className="font-heading font-bold text-[15px] m-0 mb-2 text-ink">
              در این مطلب
            </h2>
            <ol className="m-0 ps-5 list-[persian] grid gap-1 text-[14px] leading-[1.8] text-ink-2 marker:text-muted">
              {article.toc.map((h) => (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    className="inline-block py-1.5 hover:text-ink underline-offset-4 hover:underline"
                  >
                    {h.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {/* Article body */}
        <article
          className="prose-blog"
          dangerouslySetInnerHTML={{ __html: article?.html ?? post.body }}
        />

        {/* Shop the story */}
        <aside className="mt-16 rounded-[var(--radius-lg)] bg-surface ring-1 ring-inset ring-rule p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <span className="kicker mb-2">در فروشگاه لوکسرا</span>
            <p className="font-heading font-bold text-[20px] leading-snug text-ink m-0">
              {shopCategory && shopCategory.id !== 'new'
                ? CATEGORY_HEADINGS[shopCategory.id]
                : 'تازه‌ترین زیورآلات'}
            </p>
            <p className="text-[13.5px] text-ink-2 m-0 mt-1.5">ارسال: {DELIVERY_PROMISE.short}</p>
          </div>
          <a
            href={`/category/${shopCategory?.id ?? 'new'}`}
            className={`${BTN_CLS} shrink-0 justify-center`}
          >
            دیدن مدل‌ها
            <span className="arr">
              <Icon name="arrow-left" size={16} />
            </span>
          </a>
        </aside>

        <div className="mt-10">
          <a href="/blog" className="link-draw group">
            <Icon
              name="arrow-right"
              size={15}
              className="transition-transform duration-[var(--dur-fast)] group-hover:translate-x-1"
            />
            بازگشت به مجله
          </a>
        </div>
      </div>

      {/* More articles */}
      {morePosts.length > 0 && (
        <section className="section-band">
          <div className="page-section">
            <div className="flex items-end justify-between gap-4 mb-8 pb-5 border-b border-rule">
              <div>
                <span className="kicker mb-3">ادامه‌ی مطالعه</span>
                <h2 className="t-h2 m-0 text-ink">مطالب بیشتر از مجله</h2>
              </div>
              <ViewAllLink href="/blog">همه‌ی مطالب مجله</ViewAllLink>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
              {morePosts.map((p) => (
                <a key={p.id} href={`/blog/${p.slug}`} className="group flex flex-col">
                  <div className="aspect-[3/2] overflow-hidden bg-plate rounded-[var(--radius)] ring-1 ring-inset ring-rule transition-shadow duration-[var(--dur-fast)] group-hover:shadow-[var(--shadow-lift)]">
                    {p.featured_image_url ? (
                      <img
                        {...imgSet(p.featured_image_url, {
                          widths: [320, 480, 640],
                          ratio: 3 / 2,
                          sizes: '(max-width: 720px) 100vw, 33vw',
                        })}
                        alt=""
                        width={640}
                        height={427}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-[var(--dur-panel)] ease-[var(--ease-lux)] group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="w-full h-full blog-placeholder-art" />
                    )}
                  </div>
                  <h3 className="font-heading font-bold text-[17px] leading-[1.45] m-0 mt-4 text-ink group-hover:text-plum transition-colors">
                    {p.title}
                  </h3>
                  {p.excerpt && (
                    <p className="text-[13px] leading-[1.8] text-ink-2 line-clamp-2 m-0 mt-2">
                      {p.excerpt}
                    </p>
                  )}
                </a>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  )
}

export default BlogDetailPage
