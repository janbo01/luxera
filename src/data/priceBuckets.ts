/**
 * One set of price bands for the gift finder and the category filter, cut where the catalogue
 * actually splits (most pieces sit under ۶۰۰ هزار). A gift answer hands off to a filtered
 * category as `?budget=<id>`. A band includes `min` and stops before `max`.
 */
export interface PriceBucket {
  id: string
  label: string
  min: number
  max: number
}

export const PRICE_BUCKETS: PriceBucket[] = [
  { id: 'b1', label: 'زیر ۲۵۰ هزار', min: 0, max: 250_000 },
  { id: 'b2', label: '۲۵۰ تا ۴۰۰ هزار', min: 250_000, max: 400_000 },
  { id: 'b3', label: '۴۰۰ تا ۶۰۰ هزار', min: 400_000, max: 600_000 },
  { id: 'b4', label: 'بالای ۶۰۰ هزار', min: 600_000, max: Infinity },
]

export const inBucket = (price: number, b: PriceBucket): boolean => price >= b.min && price < b.max
