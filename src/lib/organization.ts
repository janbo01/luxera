import type { SocialSettings } from './ssr'
import { SITE_DESCRIPTION } from '../data/claims'
import { toLatinDigits } from '../utils/format'

const SITE_URL = 'https://luxera.ir'
export const ORGANIZATION_ID = `${SITE_URL}/#organization`

/** Iranian numbers as stored in settings (09…, 021…, +98…) in E.164 form. */
function toE164(raw: string): string {
  const digits = toLatinDigits(raw).replace(/[^\d+]/g, '')
  if (!digits) return ''
  if (digits.startsWith('+')) return digits
  if (digits.startsWith('0098')) return `+${digits.slice(2)}`
  if (digits.startsWith('98')) return `+${digits}`
  if (digits.startsWith('0')) return `+98${digits.slice(1)}`
  return digits
}

/**
 * The one brand entity every page publishes, built from store settings so the social
 * profiles and phone numbers match what the footer and contact page show.
 */
export function organizationNode(settings: SocialSettings): Record<string, unknown> {
  const mobile = toE164(settings.support_phone || settings.whatsapp_number)
  const landline = toE164(settings.support_landline)
  const sameAs = [settings.instagram_url, settings.bale_link, settings.ita_link].filter(Boolean)
  return {
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: 'لوکسرا',
    alternateName: 'Luxera',
    url: SITE_URL,
    logo: `${SITE_URL}/icon-512.png`,
    description: SITE_DESCRIPTION,
    telephone: landline || mobile || undefined,
    address: { '@type': 'PostalAddress', addressLocality: 'تهران', addressCountry: 'IR' },
    areaServed: 'IR',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      telephone: mobile || undefined,
      email: settings.support_email || undefined,
      availableLanguage: 'Persian',
      areaServed: 'IR',
      hoursAvailable: {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '10:00',
        closes: '22:00',
      },
    },
    sameAs: sameAs.length ? sameAs : undefined,
  }
}
