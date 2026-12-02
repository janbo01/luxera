import { useEffect, useRef, type FC } from 'react'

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
  useEffect(() => {
    if (!id) return
    const t = window.setTimeout(() => onExpireRef.current(), UNDO_MS)
    return () => window.clearTimeout(t)
  }, [id])

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-6 z-[var(--z-toast)] flex justify-center px-4 pointer-events-none max-[720px]:bottom-[calc(56px+env(safe-area-inset-bottom)+12px)]"
    >
      {toast && (
        <div className="pointer-events-auto flex items-center gap-3 w-full max-w-[420px] ps-5 pe-2 py-2 rounded-full bg-ink text-bg shadow-[var(--shadow-lift)] animate-sg-fade">
          <span className="flex-1 min-w-0 truncate text-[14px]">{toast.message}</span>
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
