import { useState, useEffect, useRef, memo, type FC } from 'react'
import { usePageMeta } from '../hooks/usePageMeta'
import type { ServerInitialData } from '../context/initialData'
import { getBlogPosts, type ApiBlogPost, type ApiBlogPostList } from '../api/blog'
import PageHeader from '../components/shared/PageHeader'
import LoadError from '../components/shared/LoadError'
import { formatNumber, toFa } from '../utils/format'
import { imgSet } from '../utils/cdnImage'
import Icon from '../components/icons/Icon'
import { LABELS, PAGE_TITLES } from '../data/navigation'

declare global {
  interface Window {
    __BLOG_LIST_INITIAL__?: ApiBlogPostList
  }
}

function getInitialList(serverList: ApiBlogPostList | undefined): ApiBlogPostList | null {
  if (serverList) return serverList
  if (typeof window !== 'undefined' && window.__BLOG_LIST_INITIAL__) {
    return window.__BLOG_LIST_INITIAL__
  }
  return null
}

export const blogPageHref = (n: number) => (n > 1 ? `/blog?page=${n}` : '/blog')

/** First, last, and the pages next to the current one; null marks a gap. */
function pageWindow(page: number, total: number): (number | null)[] {
  const keep = new Set([1, total, page - 1, page, page + 1].filter((n) => n >= 1 && n <= total))
  const out: (number | null)[] = []
  let prev = 0
  for (const n of [...keep].sort((a, b) => a - b)) {
    if (n - prev === 2) out.push(n - 1)
    else if (n - prev > 2) out.push(null)
    out.push(n)
    prev = n
  }
  return out
}

/* ─── Featured hero card (newest post, page 1 only) ─────────── */
const FeaturedPostCard = memo(function FeaturedPostCard({ post }: { post: ApiBlogPost }) {
  const date = post.published_at
    ? new Date(post.published_at).toLocaleDateString('fa-IR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'Asia/Tehran',
      })
    : null

  return (
    <a
      href={`/blog/${post.slug}`}
      className="group flex flex-col-reverse md:grid md:grid-cols-[1fr_1.15fr] rounded-[var(--radius-lg)] ring-1 ring-inset ring-rule bg-surface overflow-hidden transition-shadow duration-[var(--dur-fast)] hover:shadow-[var(--shadow-lift)] mb-12 max-[640px]:mb-10"
    >
      {/* Text side — first in DOM = right side in RTL grid */}
      <div className="p-6 sm:p-10 lg:p-14 flex flex-col justify-center gap-8">
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-plum/10 text-plum text-[12.5px] font-medium leading-none">
              مقاله‌ی ویژه
            </span>
            {date && <span className="label-fa">{date}</span>}
          </div>
          <h2 className="font-heading font-bold text-[clamp(22px,2.4vw,32px)] leading-[1.45] m-0 text-ink group-hover:text-plum transition-colors duration-[var(--dur-fast)] max-w-[30ch] line-clamp-3">
            {post.title}
          </h2>
          {post.excerpt && (
            <p className="text-[14px] leading-[1.9] text-ink-2 line-clamp-3">{post.excerpt}</p>
          )}
        </div>
        <span className="inline-flex items-center gap-2.5 text-[13px] text-ink font-medium self-start group-hover:text-plum transition-colors">
          ادامه مطلب
          <span
            aria-hidden="true"
            className="transition-transform duration-[var(--dur-fast)] group-hover:-translate-x-1.5"
          >
            <Icon name="arrow-left" size={14} strokeWidth={1.8} />
          </span>
          <span className="block h-px bg-current opacity-40 transition-all duration-[var(--dur-panel)] ease-[var(--ease-lux)] w-5 group-hover:w-10" />
        </span>
      </div>

      {/* Image side — second in DOM = left side in RTL grid, top in mobile (flex-col-reverse) */}
      <div className="aspect-[4/3] md:aspect-auto md:min-h-[420px] relative overflow-hidden bg-plate flex-shrink-0">
        {post.featured_image_url ? (
          <img
            {...imgSet(post.featured_image_url, {
              widths: [480, 640, 720, 960],
              ratio: 4 / 3,
              // Phones: the card sits inside the page gutters, not edge to edge.
              sizes: '(max-width: 768px) calc(100vw - 40px), 50vw',
            })}
            // The link already reads the title; repeating it as alt says it twice.
            alt=""
            width={960}
            height={720}
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-[var(--dur-panel)] ease-[var(--ease-lux)] group-hover:scale-[1.04]"
          />
        ) : (
          <div className="absolute inset-0 blog-placeholder-art" />
        )}
      </div>
    </a>
  )
})

/* ─── Standard grid card ────────────────────────────────────── */
const PostCard = memo(function PostCard({
  post,
  index,
  lead = false,
}: {
  post: ApiBlogPost
  index: number
  /** First row of a page without the featured card: its images are the first screen. */
  lead?: boolean
}) {
  const date = post.published_at
    ? new Date(post.published_at).toLocaleDateString('fa-IR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'Asia/Tehran',
      })
    : null

  return (
    <a
      href={`/blog/${post.slug}`}
      // The first row can be the first screen (pages 2+ have no featured card), so it paints at once.
      className={`group flex flex-col${index < 3 ? '' : ' animate-rise'}`}
      style={index < 3 ? undefined : { animationDelay: `${Math.min(index - 3, 5) * 65}ms` }}
    >
      <div className="aspect-[3/2] overflow-hidden bg-plate flex-shrink-0 rounded-[var(--radius)] ring-1 ring-inset ring-rule transition-shadow duration-[var(--dur-fast)] group-hover:shadow-[var(--shadow-lift)]">
        {post.featured_image_url ? (
          <img
            {...imgSet(post.featured_image_url, {
              widths: [320, 480, 640],
              ratio: 3 / 2,
              sizes: '(max-width: 720px) 100vw, 33vw',
            })}
            // The link already reads the title; repeating it as alt says it twice.
            alt=""
            width={640}
            height={427}
            loading={lead ? 'eager' : 'lazy'}
            fetchPriority={lead && index === 0 ? 'high' : 'auto'}
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-[var(--dur-panel)] ease-[var(--ease-lux)] group-hover:scale-[1.04]"
          />
        ) : (
          <div className="w-full h-full blog-placeholder-art" />
        )}
      </div>

      <div className="pt-4 px-0.5 flex flex-col gap-2 flex-1">
        {date && <span className="label-fa">{date}</span>}
        <h3 className="font-heading font-bold text-[clamp(16px,1.8vw,19px)] leading-[1.45] m-0 text-ink group-hover:text-plum transition-colors duration-[var(--dur-fast)]">
          {post.title}
        </h3>
        {post.excerpt && (
          <p className="text-[13px] leading-[1.8] text-ink-2 line-clamp-2">{post.excerpt}</p>
        )}
        <span className="mt-auto pt-2 inline-flex items-center gap-2 text-[12.5px] text-ink-2 font-medium group-hover:text-plum transition-colors">
          ادامه مطلب
          <span
            aria-hidden="true"
            className="transition-transform duration-[var(--dur-fast)] group-hover:-translate-x-1"
          >
            <Icon name="arrow-left" size={14} strokeWidth={1.8} />
          </span>
        </span>
      </div>
    </a>
  )
})

const PAGE_LINK_CLS =
  'w-11 h-11 rounded-full grid place-items-center border text-sm transition-colors duration-[var(--dur-fast)]'

const PageLink: FC<{
  n: number
  label: string
  current?: boolean
  disabled?: boolean
  className?: string
  children: React.ReactNode
}> = ({ n, label, current = false, disabled = false, className = '', children }) =>
  current || disabled ? (
    <span
      aria-current={current ? 'page' : undefined}
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={`${PAGE_LINK_CLS} ${className} ${current ? 'border-ink bg-ink text-bg font-medium' : 'border-rule bg-surface text-ink-2 opacity-30'}`}
    >
      {children}
    </span>
  ) : (
    <a
      href={blogPageHref(n)}
      aria-label={label}
      className={`${PAGE_LINK_CLS} ${className} border-rule bg-surface text-ink-2 hover:border-ink hover:bg-ink hover:text-bg`}
    >
      {children}
    </a>
  )

/* ─── Page ──────────────────────────────────────────────────── */
interface BlogListPageProps {
  initialData?: ServerInitialData
  /** From the URL (/blog?page=n), read on the server so every page is a real, crawlable link. */
  page?: number
}

const BlogListPage: FC<BlogListPageProps> = ({ initialData, page = 1 }) => {
  const { blogList: serverList } = initialData ?? {}
  const [data, setData] = useState<ApiBlogPostList | null>(() => getInitialList(serverList))
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(() => !getInitialList(serverList))
  const [reloadKey, setReloadKey] = useState(0)

  const hadInitialData = useRef(!!getInitialList(serverList))

  usePageMeta({
    title: page > 1 ? `${PAGE_TITLES.blog}، صفحه‌ی ${toFa(page)}` : PAGE_TITLES.blog,
    description:
      'در مجله‌ی لوکسرا درباره‌ی انتخاب زیورآلات فانتزی، ست کردن آن‌ها با لباس و مراقبت از روکش زیورآلات بخوانید.',
    canonical: blogPageHref(page),
  })

  useEffect(() => {
    if (hadInitialData.current) {
      hadInitialData.current = false
      return
    }
    let cancelled = false
    getBlogPosts(page)
      .then((list) => !cancelled && setData(list))
      .catch(() => !cancelled && setError(true))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [page, reloadKey])

  const retry = () => {
    setError(false)
    setLoading(true)
    setReloadKey((k) => k + 1)
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1
  const isInitialLoading = loading && !data

  return (
    <div className="max-w-[var(--maxw)] mx-auto px-[var(--pad)] pb-12">
      <div className="-mx-[var(--pad)] mb-8 md:mb-12">
        <PageHeader
          crumbs={[
            { label: LABELS.blog, to: page > 1 ? '/blog' : undefined },
            ...(page > 1 ? [{ label: `صفحه‌ی ${toFa(page)}` }] : []),
          ]}
          title="مجله‌ی جواهرات فانتزی لوکسرا"
          description="اینجا درباره‌ی انتخاب زیورآلات، ست کردن آن‌ها با لباس و نگهداری از مدل‌های روکش‌دار می‌خوانید."
          meta={data ? <span>{formatNumber(data.total)} مطلب</span> : undefined}
        />
      </div>

      {/* ── Loading skeleton ── */}
      {isInitialLoading ? (
        <>
          {/* Featured skeleton */}
          <div
            className="animate-pulse flex flex-col-reverse md:grid md:grid-cols-[1fr_1.15fr] rounded-[var(--radius-lg)] ring-1 ring-inset ring-rule bg-surface overflow-hidden mb-12 max-[640px]:mb-10"
            aria-hidden="true"
          >
            <div className="p-6 sm:p-10 lg:p-14 flex flex-col justify-center gap-5">
              <div className="flex gap-3 items-center">
                <div className="h-5 w-14 bg-plate" />
                <div className="h-3 w-24 bg-plate rounded" />
              </div>
              <div className="h-8 bg-plate w-4/5 rounded" />
              <div className="h-4 bg-plate w-full rounded" />
              <div className="h-4 bg-plate w-5/6 rounded" />
            </div>
            <div className="aspect-[4/3] md:aspect-auto md:min-h-[420px] bg-plate" />
          </div>
          {/* Grid skeletons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="animate-pulse border border-rule overflow-hidden">
                <div className="aspect-[3/2] bg-plate" />
                <div className="p-5 flex flex-col gap-3 bg-surface">
                  <div className="h-3 bg-plate w-20 rounded" />
                  <div className="h-5 bg-plate w-5/6 rounded" />
                  <div className="h-3 bg-plate w-full rounded" />
                </div>
              </div>
            ))}
          </div>
        </>
      ) : error ? (
        <LoadError what="مقاله‌ها" onRetry={retry} className="py-24" />
      ) : data?.posts.length === 0 ? (
        page > 1 ? (
          <p className="text-center text-muted py-24">
            این صفحه مطلبی ندارد.{' '}
            <a href="/blog" className="text-copper-dark underline underline-offset-4">
              بازگشت به صفحه‌ی اول مجله
            </a>
          </p>
        ) : (
          <p className="text-center text-muted py-24">هنوز مقاله‌ای منتشر نشده است.</p>
        )
      ) : data ? (
        <div>
          {/* Featured card: page 1 only — the newest post. On later pages «مقاله‌ی ویژه»
              would stamp whichever older post happened to come first. */}
          {page === 1 && <FeaturedPostCard post={data.posts[0]} />}

          {/* Remaining posts grid (every post on later pages) */}
          {data.posts.length > (page === 1 ? 1 : 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10 md:gap-y-12">
              {data.posts.slice(page === 1 ? 1 : 0).map((post, i) => (
                <PostCard key={post.id} post={post} index={i} lead={page > 1 && i < 3} />
              ))}
            </div>
          )}

          {/* Pagination: plain links, so Back, shared links and crawlers all keep the page. */}
          {totalPages > 1 && (
            <nav aria-label="صفحه‌های مجله" className="mt-16">
              <ul className="list-none p-0 m-0 flex items-center justify-center gap-1.5 flex-wrap">
                <li>
                  <PageLink
                    n={page - 1}
                    disabled={page <= 1}
                    label="صفحه‌ی قبلی"
                    className="text-lg leading-none"
                  >
                    ›
                  </PageLink>
                </li>
                {pageWindow(page, totalPages).map((n, i) =>
                  n === null ? (
                    <li
                      key={`gap-${i}`}
                      aria-hidden="true"
                      className="w-8 h-11 grid place-items-center text-muted text-sm"
                    >
                      …
                    </li>
                  ) : (
                    <li key={n}>
                      <PageLink n={n} current={n === page} label={`صفحه‌ی ${toFa(n)}`}>
                        {toFa(n)}
                      </PageLink>
                    </li>
                  ),
                )}
                <li>
                  <PageLink
                    n={page + 1}
                    disabled={page >= totalPages}
                    label="صفحه‌ی بعدی"
                    className="text-lg leading-none"
                  >
                    ‹
                  </PageLink>
                </li>
              </ul>
            </nav>
          )}
        </div>
      ) : null}
    </div>
  )
}

export default BlogListPage
