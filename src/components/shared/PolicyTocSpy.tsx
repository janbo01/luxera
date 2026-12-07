import { useEffect, type FC } from 'react'

/** Below this distance from the viewport top, a section counts as the one being read. */
const READ_LINE = 160

/**
 * Highlights the policy contents entry (PolicySections) for the section being read. The page
 * itself is static HTML; this tiny island renders nothing and only moves aria-current through
 * the list's links, which the list's styles key off. Hydrate it with client:idle (it has no
 * markup for client:visible to watch).
 */
const PolicyTocSpy: FC = () => {
  useEffect(() => {
    const links = Array.from(
      document.querySelectorAll<HTMLAnchorElement>(
        'nav[aria-labelledby="policy-toc"] a[href^="#"]',
      ),
    )
    const ids = links.map((a) => decodeURIComponent(a.hash.slice(1)))
    if (!ids.length) return
    let frame = 0
    const update = () => {
      frame = 0
      let current = ids[0]
      for (const id of ids) {
        const el = document.getElementById(`sec-${id}`)
        if (el && el.getBoundingClientRect().top <= READ_LINE) current = id
      }
      // At the very bottom the last short sections can never reach the line; mark the last one.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = ids[ids.length - 1]
      }
      links.forEach((a, i) => {
        if (ids[i] === current) a.setAttribute('aria-current', 'location')
        else a.removeAttribute('aria-current')
      })
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])
  return null
}

export default PolicyTocSpy
