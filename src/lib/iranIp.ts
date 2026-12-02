import { IR_V4, IR_V6 } from './irNetworks'

function parseV4(ip: string): number | null {
  const parts = ip.split('.')
  if (parts.length !== 4) return null
  let n = 0
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null
    const v = Number(p)
    if (v > 255) return null
    n = n * 256 + v
  }
  return n
}

/** Top 64 bits of an IPv6 address as 16 hex digits, or null when it isn't one. */
function parseV6High(ip: string): string | null {
  const addr = ip.split('%')[0].toLowerCase()
  if (!/^[0-9a-f:]+$/.test(addr) || !addr.includes(':')) return null
  const halves = addr.split('::')
  if (halves.length > 2) return null
  const head = halves[0] ? halves[0].split(':') : []
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : []
  const fill = halves.length === 2 ? 8 - head.length - tail.length : 0
  if (fill < 0 || (halves.length === 1 && head.length !== 8)) return null
  const groups = [...head, ...Array(fill).fill('0'), ...tail]
  if (groups.some((g) => g.length === 0 || g.length > 4)) return null
  return groups
    .slice(0, 4)
    .map((g) => g.padStart(4, '0'))
    .join('')
}

function inRanges<T>(flat: readonly T[], value: T): boolean {
  let lo = 0
  let hi = flat.length / 2 - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (value < flat[mid * 2]) hi = mid - 1
    else if (value > flat[mid * 2 + 1]) lo = mid + 1
    else return true
  }
  return false
}

function isPrivateV4(n: number): boolean {
  const a = n >>> 24
  const b = (n >>> 16) & 255
  return (
    a === 10 ||
    a === 127 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  )
}

/**
 * Whether an address is registered to Iran. `null` when the answer is meaningless:
 * not an IP, or a private/loopback address (local development, a proxy hop).
 */
export function isIranianIp(raw: string): boolean | null {
  const ip = raw.trim().replace(/^\[|\]$/g, '')
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)
  const v4 = parseV4(mapped ? mapped[1] : ip)
  if (v4 !== null) return isPrivateV4(v4) ? null : inRanges(IR_V4, v4)
  const v6 = parseV6High(ip)
  if (v6 === null) return null
  if (
    v6 === '0000000000000000' ||
    v6.startsWith('fc') ||
    v6.startsWith('fd') ||
    v6.startsWith('fe8')
  )
    return null
  return inRanges(IR_V6, v6)
}
