import { useEffect, useRef, useState, type FC } from 'react'

export const UNDO_MS = 6000

interface UndoToastProps {
  /** What just happened, e.g. «آدرس حذف شد»; a new id restarts the timer. Null hides it. */
  toast: { id: string; message: string } | null
  onUndo: () => void
  /** The toast timed out: the change stands. */
  onExpire: () => void
}

/** A short confirmation with an undo button, for removals that would otherwise be final. */
const UndoToast: FC<UndoToastProps> = ({ toast, onUndo, onExpire }) => {
  const onExpireRef = useRef(onExpire)
  useEffect(() => {
    onExpireRef.current = onExpire
  })
  const id = toast?.id
  // The countdown holds while the pointer or keyboard focus is on the toast, and resumes
  // with whatever time was left, so reaching for «بازگردانی» never loses the race.
  // Keyed by toast id: a toast that vanished under the pointer must not hold the next one.
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const paused = !!id && (hoveredId === id || focusedId === id)
  const remainingRef = useRef(UNDO_MS)
  const timerIdRef = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (!id) return
    if (timerIdRef.current !== id) {
      timerIdRef.current = id
      remainingRef.current = UNDO_MS
    }
    if (paused) return
    const started = Date.now()
    const t = window.setTimeout(() => onExpireRef.current(), remainingRef.current)
    return () => {
      window.clearTimeout(t)
      remainingRef.current = Math.max(0, remainingRef.current - (Date.now() - started))
    }
  }, [id, paused])

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-6 z-[var(--z-toast)] flex justify-center px-4 pointer-events-none max-[720px]:bottom-[calc(56px+env(safe-area-inset-bottom)+12px)]"
    >
      {toast && (
        <div
          className="pointer-events-auto flex items-center gap-3 w-full max-w-[420px] ps-5 pe-2 py-2 rounded-[var(--radius-lg)] bg-ink text-bg shadow-[var(--shadow-lift)] animate-sg-fade"
          onMouseEnter={() => setHoveredId(toast.id)}
          onMouseLeave={() => setHoveredId(null)}
          onFocus={() => setFocusedId(toast.id)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusedId(null)
          }}
        >
          <span className="flex-1 min-w-0 line-clamp-2 text-[14px] leading-[1.6]">
            {toast.message}
          </span>
          <button
            type="button"
            onClick={onUndo}
            className="shrink-0 h-11 px-4 rounded-full bg-bg text-ink text-[13.5px] font-medium transition-colors duration-[var(--dur-fast)] hover:bg-bg-2"
          >
            بازگردانی
          </button>
        </div>
      )}
    </div>
  )
}

export default UndoToast
