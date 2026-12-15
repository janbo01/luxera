import type { FC, ReactNode } from 'react'
import Icon from '../icons/Icon'

interface ContactCtaProps {
  title: string
  children: ReactNode
  /** A second, quieter link beside «تماس با ما» (e.g. the FAQ). */
  secondary?: { href: string; label: string }
  className?: string
}

/**
 * The one closing «need help?» band for the info pages (about, shipping, FAQ), so they end the
 * same way instead of each drawing its own block. Light, so it doesn't merge into the dark
 * footer below it. Static HTML: no hooks, no handlers.
 */
const ContactCta: FC<ContactCtaProps> = ({ title, children, secondary, className = '' }) => (
  <aside
    className={`rounded-[var(--radius-lg)] bg-petal text-ink p-[clamp(28px,4vw,48px)] flex items-center justify-between gap-6 max-[640px]:flex-col max-[640px]:items-start ${className}`}
  >
    <div className="flex flex-col gap-2">
      <h2 className="t-h2 m-0">{title}</h2>
      <p className="m-0 text-[15px] leading-[1.8] text-ink-2 max-w-[52ch]">{children}</p>
    </div>
    <div className="flex gap-3 flex-wrap shrink-0 max-[640px]:w-full">
      <a
        href="/contact"
        className="inline-flex items-center justify-center gap-2.5 min-h-12 px-6 rounded-full bg-ink text-bg text-[15px] font-medium transition-colors duration-[var(--dur-fast)] hover:bg-plum max-[640px]:flex-1"
      >
        تماس با ما
        <Icon name="arrow-left" size={16} />
      </a>
      {secondary && (
        <a
          href={secondary.href}
          className="inline-flex items-center justify-center min-h-12 px-6 rounded-full ring-1 ring-inset ring-ink/30 text-ink text-[15px] transition-colors duration-[var(--dur-fast)] hover:ring-ink max-[640px]:flex-1"
        >
          {secondary.label}
        </a>
      )}
    </div>
  </aside>
)

export default ContactCta
