import { useCallback, useSyncExternalStore } from 'react'

/**
 * Whether a media query matches. The server has no viewport, so it renders as "no match";
 * useSyncExternalStore then hydrates with that same value and re-renders with the real one.
 * Reading matchMedia in the initial state instead made phones hydrate with different
 * attributes than the server sent (the filter panel's role="dialog" vs "region"), which
 * React leaves unpatched.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}

export const BREAKPOINTS = {
  mobile: '(max-width: 767px)',
  tablet: '(max-width: 1023px)',
  desktop: '(min-width: 1024px)',
} as const
