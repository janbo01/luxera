import type { FC, ReactNode } from 'react'

/** Small line icons for the jewellery categories, drawn on a 24px grid with the same
 *  weight and round joins as the lucide icons elsewhere in the header. The large tile
 *  illustrations (src/illustrations) use hairline strokes that vanish at this size. */
const PATHS: Record<string, ReactNode> = {
  necklaces: (
    <>
      <path d="M4 3.5c1.2 5.8 4.3 8.8 8 8.8s6.8-3 8-8.8" />
      <path d="M12 12.3v1.5" />
      <path d="M12 14.3c-1.9 2.3-2.8 4-2.8 5.3a2.8 2.8 0 0 0 5.6 0c0-1.3-.9-3-2.8-5.3Z" />
    </>
  ),
  bracelets: (
    <>
      <ellipse cx="12" cy="10.5" rx="8.5" ry="5" />
      <ellipse cx="12" cy="10.5" rx="5.2" ry="2.1" />
      <path d="M3.5 10.5v2c0 2.8 3.8 5 8.5 5s8.5-2.2 8.5-5v-2" />
    </>
  ),
  rings: (
    <>
      <circle cx="12" cy="15" r="6" />
      <path d="M9.5 6.5 12 9l2.5-2.5L13 4.5h-2Z" />
      <path d="M9.5 6.5h5" />
    </>
  ),
  earrings: (
    <>
      <circle cx="7.5" cy="4.5" r="1.25" />
      <path d="M7.5 5.75V9" />
      <path d="M7.5 9.5c-1.8 2.3-2.7 4-2.7 5.4a2.7 2.7 0 0 0 5.4 0c0-1.4-.9-3.1-2.7-5.4Z" />
      <circle cx="16.5" cy="4.5" r="1.25" />
      <path d="M16.5 5.75V9" />
      <path d="M16.5 9.5c-1.8 2.3-2.7 4-2.7 5.4a2.7 2.7 0 0 0 5.4 0c0-1.4-.9-3.1-2.7-5.4Z" />
    </>
  ),
  sets: (
    <>
      <path d="M7 3.5c.7 4.4 2.6 6.6 5 6.6s4.3-2.2 5-6.6" />
      <path d="M12 10.1v.9" />
      <circle cx="12" cy="12.8" r="1.8" />
      <path d="M5 14v1.5" />
      <circle cx="5" cy="17.8" r="2.1" />
      <path d="M19 14v1.5" />
      <circle cx="19" cy="17.8" r="2.1" />
    </>
  ),
}

const CategoryIcon: FC<{ id: string; size?: number; className?: string }> = ({
  id,
  size = 24,
  className,
}) => {
  const paths = PATHS[id]
  if (!paths) return null
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {paths}
    </svg>
  )
}

export default CategoryIcon
