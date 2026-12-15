import { useEffect, useState, useMemo, memo, type FC } from 'react'

import { getBlogPosts, type ApiBlogPost } from '../../api/blog'
import SectionHeader from '../shared/SectionHeader'
import CarouselArrows from '../shared/CarouselArrows'
import { useCarousel } from '../../hooks'
import ViewAllLink from '../shared/ViewAllLink'
import type { HomeInitialData } from './homeInitial'
import { imgSet } from '../../utils/cdnImage'
import { LABELS } from '../../data/navigation'

const VISIBLE = 3

const BlogCard = memo(function BlogCard({ post }: { post: ApiBlogPost }) {
  const date = post.published_at
    ? new Date(post.published_at).toLocaleDateString('fa-IR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'Asia/Tehran',
      })
    : null

  return (
    <a href={`/blog/${post.slug}`} className="group flex flex-col gap-3 rounded-[var(--radius)]">
      <div className="aspect-[16/10] overflow-hidden bg-plate rounded-[var(--radius)] flex-shrink-0">
        {post.featured_image_url ? (
          <img
            {...imgSet(post.featured_image_url, {
              widths: [320, 480, 640],
              ratio: 16 / 10,
              sizes: '(max-width: 767px) 80vw, 31vw',
            })}
            alt=""
            width={480}
            height={300}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-[var(--dur-panel)] ease-[var(--ease-lux)] group-hover:scale-[1.04]"
          />
        ) : (
          <div className="w-full h-full blog-placeholder-art" />
        )}
      </div>
      <div className="flex flex-col gap-1.5 px-0.5">
        {date && <span className="text-[12.5px] font-medium text-copper-dark">{date}</span>}
        <h3 className="font-heading font-bold text-[17px] md:text-[19px] leading-[1.6] text-ink group-hover:text-plum transition-colors duration-[var(--dur-fast)] line-clamp-2 m-0">
          {post.title}
        </h3>
      </div>
    </a>
  )
})

const SkeletonCard = () => (
  <div className="animate-pulse flex-shrink-0 w-[clamp(240px,80vw,360px)] md:w-auto flex flex-col gap-3">
    <div className="aspect-[16/10] bg-plate rounded-[var(--radius)]" />
    <div className="h-2.5 bg-plate w-20 rounded" />
    <div className="h-4 bg-plate w-5/6 rounded" />
  </div>
)

const SKELETONS = Array.from({ length: VISIBLE }, (_, i) => <SkeletonCard key={i} />)

interface BlogCarouselProps {
  /** Posts fetched during SSR (index.astro), so the server renders the real cards. */
  initial?: HomeInitialData['blog']
}

const BlogCarousel: FC<BlogCarouselProps> = ({ initial }) => {
  // Client-fetched fallback, used only when SSR didn't provide posts.
  const [fetchedPosts, setFetchedPosts] = useState<ApiBlogPost[] | null>(null)
  const [fetching, setFetching] = useState(true)

  const injected = initial
  const hasInjected = !!injected?.posts?.length

  const posts = useMemo<ApiBlogPost[]>(() => {
    if (fetchedPosts) return fetchedPosts
    if (injected?.posts?.length) return injected.posts as ApiBlogPost[]
    return []
  }, [fetchedPosts, injected])

  const loading = !hasInjected && fetching
  const { trackRef, canPrev, canNext, scroll } = useCarousel(posts.length)

  useEffect(() => {
    if (hasInjected) return
    getBlogPosts(1, 8)
      .then((res) => setFetchedPosts(res.posts))
      .catch(() => {})
      .finally(() => setFetching(false))
  }, [hasInjected])

  const showSkeletons = loading
  // Failed or empty: the home page simply has no blog row.
  if (!loading && posts.length === 0) return null

  return (
    <section className="page-section page-section--compact cv-auto" id="blog">
      <SectionHeader
        title={
          <>
            {LABELS.blog}‌ی <em>لوکسرا</em>
          </>
        }
        aside={
          <>
            <ViewAllLink href="/blog">همه‌ی مقاله‌ها</ViewAllLink>
            <span className="contents md:hidden">
              <CarouselArrows
                canPrev={canPrev}
                canNext={canNext}
                onScroll={scroll}
                prevLabel="مقاله قبلی"
                nextLabel="مقاله بعدی"
              />
            </span>
          </>
        }
      />

      <div
        ref={trackRef}
        // Phones: a swipeable row. md and up: the three newest side by side, as in the design.
        className="flex gap-4 sm:gap-6 overflow-x-auto scrollbar-none snap-x snap-mandatory pb-2 -mx-[var(--pad)] px-[var(--pad)] scroll-px-[var(--pad)] [direction:rtl] md:grid md:grid-cols-3 md:overflow-visible md:mx-0 md:px-0 md:pb-0"
      >
        {showSkeletons
          ? SKELETONS
          : posts.map((post) => (
              <div
                key={post.id}
                className="snap-start flex-shrink-0 w-[clamp(240px,80vw,360px)] md:w-auto md:[&:nth-child(n+4)]:hidden"
              >
                <BlogCard post={post} />
              </div>
            ))}
      </div>
    </section>
  )
}

export default memo(BlogCarousel)
