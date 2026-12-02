import { create } from 'zustand'
import { STORAGE_KEYS } from '../utils/constants'

/** `abroad` = the visitor's IP is outside Iran while their clock is set to Tehran time. */
export type NetStatus = 'unknown' | 'checking' | 'iran' | 'abroad'

const CACHE_MS = 10 * 60 * 1000

function onTehranClock(): boolean {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Tehran'
  } catch {
    return false
  }
}

function readCache(): NetStatus | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS.netCheck)
    if (!raw) return null
    const { status, at } = JSON.parse(raw) as { status: NetStatus; at: number }
    return Date.now() - at < CACHE_MS ? status : null
  } catch {
    return null
  }
}

function writeCache(status: NetStatus) {
  try {
    sessionStorage.setItem(STORAGE_KEYS.netCheck, JSON.stringify({ status, at: Date.now() }))
  } catch {
    // Storage can be blocked (private mode, sandboxed frames); the check just reruns.
  }
}

interface NetState {
  status: NetStatus
  /** Resolves to the new status. `force` skips the session cache (the re-check button). */
  check: (force?: boolean) => Promise<NetStatus>
}

let inflight: Promise<NetStatus> | null = null

export const useNetStore = create<NetState>()((set) => ({
  status: 'unknown',
  check: (force = false) => {
    // Shoppers abroad without a Tehran clock are almost always genuinely abroad, not on a
    // VPN: nothing to tell them.
    if (!onTehranClock()) return Promise.resolve('unknown')
    if (!force) {
      const cached = readCache()
      if (cached) {
        set({ status: cached })
        return Promise.resolve(cached)
      }
    }
    if (inflight) return inflight
    set({ status: 'checking' })
    inflight = fetch('/api/net-check', { cache: 'no-store' })
      .then((r) => (r.ok ? (r.json() as Promise<{ ir: boolean | null }>) : { ir: null }))
      .then(({ ir }): NetStatus => (ir === false ? 'abroad' : ir === true ? 'iran' : 'unknown'))
      .catch((): NetStatus => 'unknown')
      .then((status) => {
        writeCache(status)
        set({ status })
        inflight = null
        return status
      })
    return inflight
  },
}))
