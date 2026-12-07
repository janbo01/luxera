import { toFa } from '../utils/format'

/**
 * Support answers every day within these Tehran hours (24h clock). Every page that states the
 * hours reads them from here, so changing them is one edit.
 */
export const SUPPORT_HOURS = { open: 10, close: 22 } as const

/** «۱۰ تا ۲۲» */
export const SUPPORT_HOURS_FA = `${toFa(SUPPORT_HOURS.open)} تا ${toFa(SUPPORT_HOURS.close)}`

/** 12-hour wording, «۱۰ صبح» / «۱۰ شب». */
const spoken = (h: number) => {
  if (h === 0 || h === 24) return 'نیمه‌شب'
  if (h === 12) return '۱۲ ظهر'
  if (h < 12) return `${toFa(h)} صبح`
  if (h < 17) return `${toFa(h - 12)} بعدازظهر`
  return `${toFa(h - 12)} شب`
}

/** «۱۰ صبح تا ۱۰ شب» */
export const SUPPORT_HOURS_SPOKEN = `${spoken(SUPPORT_HOURS.open)} تا ${spoken(SUPPORT_HOURS.close)}`

/** «۱۰ صبح» — when replies start again. */
export const SUPPORT_OPENS_SPOKEN = spoken(SUPPORT_HOURS.open)

/** Whether support is answering right now, by the clock in Tehran. */
export function isSupportOpen(now: Date = new Date()): boolean {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hourCycle: 'h23',
      timeZone: 'Asia/Tehran',
    }).format(now),
  )
  return hour >= SUPPORT_HOURS.open && hour < SUPPORT_HOURS.close
}
