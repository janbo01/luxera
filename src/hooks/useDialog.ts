import { useEffect, useId, useRef, type RefObject } from 'react'
import { useBodyLock } from './useBodyLock'

/** Open dialogs, newest last. Only the top one answers Escape, so closing the login
 *  modal over the cart closes just the login modal. */
const stack: string[] = []

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

interface DialogOptions {
  /** Receives focus on open; otherwise the first focusable control does. */
  initialFocus?: RefObject<HTMLElement | null>
  /** Elements beside the dialog that must stay clickable, e.g. its backdrop (inert
   *  elements receive no clicks). */
  keep?: RefObject<HTMLElement | null>[]
  /** False when the dialog doesn't cover the page and scrolling it is fine. */
  lockScroll?: boolean
}

/** Makes everything outside `node`'s branch of the document inert; returns the undo. */
function isolate(node: HTMLElement, kept: Set<HTMLElement>): () => void {
  const madeInert: HTMLElement[] = []
  const madeLive: HTMLElement[] = []
  for (let el: HTMLElement | null = node; el && el !== document.body; el = el.parentElement) {
    // An older dialog may have made this branch inert; the newer one must stay usable.
    if (el.inert) {
      el.inert = false
      madeLive.push(el)
    }
    const parent: HTMLElement | null = el.parentElement
    if (!parent) break
    for (const sib of Array.from(parent.children)) {
      if (sib === el || !(sib instanceof HTMLElement) || sib.inert || kept.has(sib)) continue
      if (sib.tagName === 'SCRIPT' || sib.tagName === 'STYLE') continue
      sib.inert = true
      madeInert.push(sib)
    }
  }
  return () => {
    madeInert.forEach((el) => (el.inert = false))
    madeLive.forEach((el) => (el.inert = true))
  }
}

/**
 * Modal behaviour for any panel: saves the focused element, moves focus in, makes everything
 * outside the dialog `inert` (so Tab can't leave it and screen readers stay inside), closes on
 * Escape when it's the top layer, and puts everything back on close.
 */
export function useDialog(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void,
  { initialFocus, keep, lockScroll = true }: DialogOptions = {},
): void {
  const id = useId()
  const onCloseRef = useRef(onClose)
  const optsRef = useRef({ initialFocus, keep })
  useEffect(() => {
    onCloseRef.current = onClose
    optsRef.current = { initialFocus, keep }
  })

  useBodyLock(open && lockScroll)

  useEffect(() => {
    const node = ref.current
    if (!open || !node) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    stack.push(id)

    const kept = new Set(
      (optsRef.current.keep ?? []).map((r) => r.current).filter((el): el is HTMLElement => !!el),
    )
    const restoreInert = isolate(node, kept)

    // A panel that transitions `visibility` is still hidden on its first frame and refuses
    // focus, so try again for a few frames until it lands.
    let raf = 0
    const moveFocus = (tries: number) => {
      const target =
        optsRef.current.initialFocus?.current ?? node.querySelector<HTMLElement>(FOCUSABLE) ?? node
      target.focus({ preventScroll: true })
      if (document.activeElement !== target && tries > 0) {
        raf = requestAnimationFrame(() => moveFocus(tries - 1))
      }
    }
    raf = requestAnimationFrame(() => moveFocus(10))

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || stack[stack.length - 1] !== id) return
      e.preventDefault()
      onCloseRef.current()
    }
    document.addEventListener('keydown', onKey)

    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('keydown', onKey)
      const at = stack.lastIndexOf(id)
      if (at !== -1) stack.splice(at, 1)
      restoreInert()
      if (opener?.isConnected && !opener.closest('[inert]')) opener.focus({ preventScroll: true })
    }
  }, [open, ref, id])
}

/** True while any dialog is open — e.g. for gestures that must not run under one. */
export const isDialogOpen = (): boolean => stack.length > 0
