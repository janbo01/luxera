export interface FaqItem {
  q: string
  a: string
}

const FAQ_HEADING = /سوالات متداول|سؤالات متداول|پرسش‌های متداول|پرسش‌های رایج/

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

/**
 * Questions from a post's FAQ section: an <h2> named like «سوالات متداول…», followed by
 * <h3> questions, each answered by the paragraphs up to the next heading.
 */
export function extractBlogFaq(body: string): FaqItem[] {
  const sections = body.split(/(?=<h2[\s>])/i)
  const faq = sections.find((s) =>
    FAQ_HEADING.test(text(s.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i)?.[1] ?? '')),
  )
  if (!faq) return []
  const items: FaqItem[] = []
  for (const part of faq.split(/(?=<h3[\s>])/i).slice(1)) {
    const q = text(part.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i)?.[1] ?? '')
    const a = text([...part.matchAll(/<(p|li)[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => m[2]).join(' '))
    if (q && a) items.push({ q, a })
  }
  return items
}
