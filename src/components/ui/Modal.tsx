import { useEffect, useRef, useState, type FC, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { useDialog } from '../../hooks/useDialog'

interface ModalProps {
  onClose: () => void
  children: ReactNode
  className?: string
  ariaLabel?: string
  ariaLabelledBy?: string
  /** md: forms (520px, the content scrolls itself) · sm: short prompts (420px, scrolls). */
  size?: 'sm' | 'md'
  /** Below 640px the panel is a bottom sheet that rides above the on-screen keyboard. */
  sheetOnPhone?: boolean
  initialFocus?: RefObject<HTMLElement | null>
}

const SIZE = {
  sm: 'max-w-[420px] overflow-y-auto',
  md: 'max-w-[520px] overflow-hidden',
}

/** Keyboard height, from the visual viewport (iOS doesn't resize the layout for it). */
function useKeyboardInset(active: boolean): number {
  const [inset, setInset] = useState(0)
  useEffect(() => {
    const vv = window.visualViewport
    if (!active || !vv) return
    const update = () => setInset(Math.max(0, window.innerHeight - vv.height - vv.offsetTop))
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [active])
  return inset
}

export const Modal: FC<ModalProps> = ({
  onClose,
  children,
  className = '',
  ariaLabel,
  ariaLabelledBy,
  size = 'md',
  sheetOnPhone = false,
  initialFocus,
}) => {
  const ref = useRef<HTMLDivElement>(null)
  useDialog(ref, true, onClose, { initialFocus })
  const keyboard = useKeyboardInset(sheetOnPhone)

  const sheet = sheetOnPhone
    ? 'max-[640px]:max-w-none max-[640px]:max-h-[92dvh] max-[640px]:rounded-b-none max-[640px]:rounded-t-[var(--radius-lg)] max-[640px]:border-b-0 max-[640px]:pb-[env(safe-area-inset-bottom)] max-[640px]:animate-sheet-up'
    : ''

  return createPortal(
    <div
      ref={ref}
      className={`fixed inset-0 z-[var(--z-dialog)] flex items-center justify-center p-6 animate-overlay-in ${sheetOnPhone ? 'max-[640px]:items-end max-[640px]:p-0' : ''}`}
      style={keyboard ? { paddingBottom: keyboard } : undefined}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
    >
      <div className="absolute inset-0 scrim" onClick={onClose} aria-hidden="true" />
      <div
        className={`relative bg-surface border border-rule rounded-[var(--radius)] w-full max-h-[90vh] flex flex-col shadow-[0_20px_60px_color-mix(in_srgb,var(--color-ink)_20%,transparent)] animate-sg-fade ${SIZE[size]} ${sheet}${className ? ` ${className}` : ''}`}
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}
