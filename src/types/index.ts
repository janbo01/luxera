export interface Product {
  id: string
  slug?: string
  fa: string
  en: string
  cat: string
  catId: string
  price: number
  oldPrice: number | null
  badge: string | null
  badgeKind?: 'new' | 'sale' | 'limited'
  illus: string
  illusAlt: string
  meta: string[]
  imageUrl?: string
  imageUrlAlt?: string
  stockCount?: number
  /** Average star rating, from the list API (absent when the product has no ratings). */
  rating?: number
  reviewCount?: number
  /** Colors currently in stock; `hex` may hold several comma-separated stops. */
  colors?: { id: string; name: string; hex?: string }[]
  /** The piece comes in real sizes (rings, bracelets), so a size must be picked on its page.
   *  Undefined when the API didn't say. See utils/productChoice. */
  hasSizes?: boolean
  /** In-stock variants. With exactly one, `soleVariantId` names it so a quick add matches
   *  the product page's cart line. */
  variantCount?: number
  soleVariantId?: string
  /** Wishlist only: the price when the shopper saved it, used to flag price drops. */
  savedPrice?: number
  /** ISO timestamp the piece was listed; groups the weekly drop. */
  createdAt?: string
}

export interface ProductDetail extends Product {
  rating: number
  reviewCount: number
  description: string
  shortDescription: string
  highlights: string[]
  specs: [string, string][]
  stockCount: number
}

export interface Category {
  id: string
  fa: string
  en: string
  num: string
  illus: string
  bg: 'plum' | 'neutral' | 'light' | 'dark' | 'copper'
}

/** The colour/size a shopper picked on the product page; labels are kept for display and notes. */
export interface CartVariant {
  id: string
  color?: string
  size?: string
}

export interface CartItem extends Product {
  /** Line identity: the product id, plus the variant id when one was chosen. */
  key: string
  qty: number
  variant?: CartVariant
}

export interface GalleryItem {
  tone: HeroTone
  illus: string
}

export interface ColorOption {
  id: string
  fa: string
  swatch: 'gold' | 'rose' | 'white'
  hex?: string
  disabled?: boolean
}

export interface SizeOption {
  id: string
  label: string
  disabled: boolean
}

export interface Review {
  name: string
  date: string
  avatar: string
  rating: number
  verified: boolean
  title: string
  body: string
  attrs: Record<string, string>
  helpful: number
  replies: number
}

export interface ReviewBreakdown {
  stars: number
  count: number
  pct: number
}

export interface Address {
  id: string
  label: string
  fullName: string
  phone: string
  province: string
  city: string
  street: string
  postalCode: string
  isDefault: boolean
}

export interface OrderItem {
  productId: string
  name: string
  qty: number
  price: number
  illus: string
  /** Product photo snapshotted at checkout; empty for orders placed before it was stored. */
  image: string
  variantLabel?: string
  /** The variant bought, when the piece had colour/size options (reorder picks it again). */
  variantId?: string
}

export type ShippingMethod = 'snapp_box' | 'tipax' | 'post'
export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'

export interface Order {
  id: string
  /** Customer-facing number; older orders may not have one. */
  number?: number
  /** Display date (Persian calendar). Filter and sort on `createdAt`, never on this. */
  date: string
  /** Raw ISO timestamp from the order service. */
  createdAt: string
  status: OrderStatus
  items: OrderItem[]
  total: number
  address: string
  trackingCode: string | null
}

export interface UserProfile {
  name: string
  /** From the API's separate name fields; undefined on profiles cached before them. */
  firstName?: string
  lastName?: string
  phone: string
  email: string
  createdAt?: string
  updatedAt?: string
  birthDate?: string
  gender?: string
  nationalId?: string
  avatarUrl?: string
}

export type Palette = 'white' | 'jewel' | 'ivory' | 'noir' | 'rose'
export type Density = 'editorial' | 'balanced' | 'shoppy'
export type HeroVariant = 'default' | 'split' | 'full'
export type HeroTone = 'plum' | 'sand' | 'copper'

export type CheckoutStep = 0 | 1 | 2
export type CouponState = 'idle' | 'loading' | 'applied' | 'error'
export type PaymentGateway = 'mock' | 'zarinpal' | 'saman'

export interface AddressForm {
  label: string
  name: string
  phone: string
  province: string
  city: string
  street: string
  postal: string
}
