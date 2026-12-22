const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

/** Persian (۰–۹) and Arabic-Indic (٠–٩) digits → ASCII, so either keyboard works. */
export function toLatinDigits(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
}

/** Search text as the catalogue spells it: Arabic ي/ك become Persian ی/ک, tatweel and
 *  doubled spaces go. A keyboard set to Arabic still finds «گردنبند». */
export function normalizeQuery(raw: string): string {
  return raw
    .replace(/ي/g, 'ی')
    .replace(/ى/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ـ/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Strip non-digits, remove leading 0098, +98 or 0, clamp to 10 chars (Iranian mobile format).
 *  The country code goes as soon as the digit after it shows a mobile number (98 then 9, or
 *  98 then 09): inputs normalise on every keystroke, so «98912…» typed digit by digit never
 *  has 12 digits at once. No local mobile number starts with 98, so this can't eat one.
 *  Phone inputs must not set maxLength: the browser cuts a pasted «09…» before this runs. */
export function normalizePhoneInput(raw: string): string {
  let local = toLatinDigits(raw).replace(/\D/g, '')
  if (local.startsWith('0098')) local = local.slice(4)
  else if (/^98(?=0?9)/.test(local)) local = local.slice(2)
  if (local.startsWith('0')) local = local.slice(1)
  return local.slice(0, 10)
}

/** A complete Iranian mobile number in local form (9XXXXXXXXX). */
export const isValidMobile = (raw: string): boolean => /^9\d{9}$/.test(normalizePhoneInput(raw))

/** Display a stored phone (E.164 or local) as a 10-digit local number. */
export function toLocalPhone(phone: string): string {
  const d = phone.replace(/\D/g, '')
  if (d.startsWith('98') && d.length === 12) return d.slice(2)
  if (d.startsWith('0') && d.length === 11) return d.slice(1)
  return d
}

/** A phone number as people read it, in Farsi digits: «۰۹۱۲ ۸۴۹ ۴۳۰۸», «۰۲۱ ۱۲۳۴ ۵۶۷۸».
 *  Anything that isn't an Iranian mobile or landline is returned as it came. */
export function groupPhone(raw: string): string {
  let d = toLatinDigits(raw).replace(/\D/g, '')
  if (d.startsWith('0098')) d = `0${d.slice(4)}`
  else if (d.startsWith('98')) d = `0${d.slice(2)}`
  else if (!d.startsWith('0')) d = `0${d}`
  if (/^09\d{9}$/.test(d)) return toFa(`${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`)
  if (/^0\d{10}$/.test(d)) return toFa(`${d.slice(0, 3)} ${d.slice(3, 7)} ${d.slice(7)}`)
  return toFa(raw)
}

export const toFa = (n: string | number): string =>
  String(n).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)] ?? d)

/** One-decimal figure (ratings) with Farsi digits and the Persian decimal sign: «۴٫۵». */
export const formatDecimal = (n: number): string => toFa(n.toFixed(1)).replace('.', '٫')

const FA_NUMBER = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 })

/** Number with Farsi digits and the Persian thousands separator («۵۱۹٬۹۰۰»), no unit. */
export const formatNumber = (n: number): string => (Number.isFinite(n) ? FA_NUMBER.format(n) : '—')

/** The gap between an amount and its unit: a normal space held by two word joiners, so it never
 *  wraps. Not U+00A0 or U+202F: IRANSans X draws them 0.05em and 0.17em wide (a space is
 *  0.35em), so «۳۴۹٬۹۰۰تومان» ran together. */
export const UNIT_SPACE = '\u2060 \u2060'

/** Number with Farsi digits, thousands separators, and the «تومان» unit. */
export const formatToman = (n: number): string => `${formatNumber(n)}${UNIT_SPACE}تومان`

export const formatPaddedIndex = (n: number): string => toFa(String(n).padStart(2, '0'))

// Jalali calendar parts in Tehran time — fixed zone so the server render and the
// visitor's browser agree (no hydration mismatch for visitors abroad).
function jalaliParts(date: Date): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
    year: 'numeric',
    month: 'numeric',
    timeZone: 'Asia/Tehran',
  }).formatToParts(date)
  const num = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return { year: num('year'), month: num('month') }
}

const RELATIVE_DAYS = ['امروز', 'فردا', 'پس‌فردا']

/** «امروز» / «فردا» / «پس‌فردا» for a YYYY-MM-DD day counted in Tehran time, else the weekday. */
export function relativeDayLabel(isoDate: string, now: Date = new Date()): string {
  if (!isoDate) return ''
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' }).format(now)
  const diff = Math.round((Date.parse(isoDate) - Date.parse(today)) / 86_400_000)
  return (
    RELATIVE_DAYS[diff] ??
    new Intl.DateTimeFormat('fa-IR', { weekday: 'long', timeZone: 'UTC' }).format(
      new Date(isoDate + 'T00:00:00Z'),
    )
  )
}

/** A delivery window as the API spells it ("09:00-12:00") → «۰۹:۰۰ تا ۱۲:۰۰». */
export const formatSlot = (label: string): string => toFa(label.replace('-', ' تا '))

const JALALI_SEASONS = ['بهار', 'تابستان', 'پاییز', 'زمستان']

/** Current Jalali year in Farsi digits, e.g. "۱۴۰۵". */
export const jalaliYear = (date: Date = new Date()): string => toFa(jalaliParts(date).year)

/** Current Jalali season and year, e.g. "پاییز ۱۴۰۵". */
export function jalaliSeason(date: Date = new Date()): string {
  const { year, month } = jalaliParts(date)
  return `${JALALI_SEASONS[Math.floor((month - 1) / 3)] ?? ''} ${toFa(year)}`.trim()
}
