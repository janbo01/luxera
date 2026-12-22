import { useEffect, useRef } from 'react'

/**
 * For chip and tab rows that scroll sideways on phones: brings the current item
 * (`aria-current`) to the middle of the row, so the page never opens with it cut off at the
 * edge. Moves only the row, never the page.
 */
export function useScrollActiveIntoRow<T extends HTMLElement>(activeKey: string) {
  const rowRef = useRef<T>(null)
  useEffect(() => {
    const row = rowRef.current
    const item = row?.querySelector<HTMLElement>('[aria-current]')
    if (!row || !item || row.scrollWidth <= row.clientWidth) return
    const r = row.getBoundingClientRect()
    const i = item.getBoundingClientRect()
    row.scrollLeft += i.left + i.width / 2 - (r.left + r.width / 2)
  }, [activeKey])
  return rowRef
}
