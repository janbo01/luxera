import type { FC } from 'react'

interface BadgeProps {
  label?: string | null
  kind?: string
}

const KIND_CLASS: Record<string, string> = {
  sale: 'bg-sale text-bg',
  new: 'bg-plum text-bg',
  limited: 'bg-gold text-ink',
}

const Badge: FC<BadgeProps> = ({ label, kind = 'new' }) =>
  label ? (
    <span
      className={`text-[13px] leading-none px-2.5 py-[6px] rounded-full font-medium shadow-[var(--shadow-soft)] product-badge ${KIND_CLASS[kind] ?? 'bg-plum text-bg'}`}
    >
      {label}
    </span>
  ) : null

export default Badge
