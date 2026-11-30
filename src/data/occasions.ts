/**
 * Seasonal gifting dates and the last day to order for delivery before them. Deadlines come
 * from the shipping windows checkout sells (data/shipping.ts): Snapp Box in Tehran is same or
 * next day; Tipax is 2–3 working days plus a day to pack. Fridays are not working days;
 * public holidays are not modelled, so the dates lean a day early rather than late.
 */
export type OccasionId = 'yalda' | 'nowruz'

interface OccasionDef {
  label: string
  /** Jalali month and day the gift should arrive by. */
  month: number
  day: number
  /** How many days ahead the campaign surfaces. */
  leadDays: number
}

export const OCCASIONS: Record<OccasionId, OccasionDef> = {
  yalda: { label: 'یلدا', month: 9, day: 30, leadDays: 30 },
  nowruz: { label: 'نوروز', month: 12, day: 28, leadDays: 30 },
}

const TEHRAN_DAYS = 1
const IRAN_WORKING_DAYS = 4
const DAY_MS = 86_400_000

export interface OccasionDeadline {
  id: OccasionId
  label: string
  /** The occasion itself (Tehran midnight). */
  date: Date
  /** Last day to order for Tehran delivery in time; null once it has passed. */
  tehranBy: Date | null
  /** Last day to order for delivery elsewhere in Iran; null once it has passed. */
  iranBy: Date | null
}

const partsFmt = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
  month: 'numeric',
  day: 'numeric',
  timeZone: 'Asia/Tehran',
})

const weekdayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'Asia/Tehran' })

function jalaliMonthDay(d: Date): { month: number; day: number } {
  const parts = partsFmt.formatToParts(d)
  const num = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return { month: num('month'), day: num('day') }
}

const isFriday = (d: Date) => weekdayFmt.format(d) === 'Fri'

/** Start of the Tehran calendar day containing `d`. */
function tehranDay(d: Date): Date {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' }).format(d)
  return new Date(`${ymd}T00:00:00+03:30`)
}

function nextOccurrence(def: OccasionDef, from: Date): Date | null {
  const start = tehranDay(from)
  for (let i = 0; i <= 366; i++) {
    const d = new Date(start.getTime() + i * DAY_MS)
    const { month, day } = jalaliMonthDay(d)
    if (month === def.month && day === def.day) return d
  }
  return null
}

function minusWorkingDays(d: Date, n: number): Date {
  let out = d
  let left = n
  while (left > 0) {
    out = new Date(out.getTime() - DAY_MS)
    if (!isFriday(out)) left--
  }
  return out
}

/** The occasion's deadlines while its campaign is on (within leadDays, not yet passed). */
export function occasionDeadline(id: OccasionId, now: Date = new Date()): OccasionDeadline | null {
  const def = OCCASIONS[id]
  const date = nextOccurrence(def, now)
  if (!date) return null
  const today = tehranDay(now)
  if (date.getTime() - today.getTime() > def.leadDays * DAY_MS) return null
  const tehran = new Date(date.getTime() - TEHRAN_DAYS * DAY_MS)
  const iran = minusWorkingDays(date, IRAN_WORKING_DAYS)
  return {
    id,
    label: def.label,
    date,
    tehranBy: tehran >= today ? tehran : null,
    iranBy: iran >= today ? iran : null,
  }
}

/** «سه‌شنبه ۲۵ آذر» */
export function formatFaDay(d: Date): string {
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'Asia/Tehran',
  }).format(d)
}

/** One line for banners and the gift finder, or null when no deadline is still open. */
export function deadlineLine(d: OccasionDeadline): string | null {
  if (d.iranBy && d.tehranBy) {
    return `برای تحویل قبل از ${d.label}: سایر شهرها تا ${formatFaDay(d.iranBy)}، تهران تا ${formatFaDay(d.tehranBy)} سفارش دهید`
  }
  if (d.tehranBy) {
    return `برای تحویل قبل از ${d.label} در تهران، تا ${formatFaDay(d.tehranBy)} سفارش دهید`
  }
  return null
}
