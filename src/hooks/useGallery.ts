import { useRef, useState } from 'react'

interface UseGalleryOptions {
  count: number
  /** A tap (not a swipe) on the main photo. */
  onTap?: () => void
}

const SWIPE_PX = 40
const TAP_PX = 10

/** Active photo, plus swipe and tap on the main image. Zoom lives in the lightbox. */
export function useGallery({ count, onTap }: UseGalleryOptions) {
  const [activeIdx, setActiveIdx] = useState(0)
  const start = useRef<{ x: number; y: number } | null>(null)

  const selectThumb = (i: number) => setActiveIdx(Math.max(0, Math.min(count - 1, i)))

  const swipeHandlers = {
    onTouchStart: (e: React.TouchEvent) => {
      // The arrows and zoom button over the photo handle their own taps.
      const onControl = (e.target as Element).closest('button, a')
      start.current =
        e.touches.length === 1 && !onControl
          ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
          : null
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = start.current
      start.current = null
      if (!s) return
      const t = e.changedTouches[0]
      const dx = t.clientX - s.x
      const dy = t.clientY - s.y
      if (Math.abs(dx) < TAP_PX && Math.abs(dy) < TAP_PX) {
        // The click that follows the tap would fire onTap a second time.
        e.preventDefault()
        onTap?.()
        return
      }
      if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return
      // RTL: the next photo waits on the left, so dragging rightwards brings it in.
      selectThumb(activeIdx + (dx > 0 ? 1 : -1))
    },
  }

  return { activeIdx, selectThumb, swipeHandlers }
}
