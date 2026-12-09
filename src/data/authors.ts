/**
 * The person who writes or edits the blog. Google weighs who stands behind an article, and a
 * named person who actually tests the pieces says more than «لوکسرا» as an organisation.
 *
 * Leave it null until a real person agrees to be named: the byline and the BlogPosting
 * author then fall back to the store. When set, both the visible byline and the markup use
 * it, so they always match.
 */
export interface BlogAuthor {
  /** Full name as it should appear in the byline, e.g. «سارا محمدی». */
  name: string
  /** Role, shown after the name and published as jobTitle, e.g. «انتخاب و تست محصولات». */
  jobTitle: string
  /** A page about this person (path on luxera.ir). The About page is fine until a bio page exists. */
  url: string
}

export const BLOG_AUTHOR: BlogAuthor | null = null
