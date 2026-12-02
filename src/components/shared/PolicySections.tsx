import type { FC, ReactNode } from 'react'
import { toFa } from '../../utils/format'

export interface PolicySection {
  id: string
  title: string
  body: ReactNode
}

export const POLICY_P = 'text-sm leading-[1.95] text-ink-2 m-0 mb-3 last:mb-0'
export const POLICY_UL = 'ps-5 my-2.5 flex flex-col gap-2 list-disc marker:text-muted'
export const POLICY_LI = 'text-sm leading-[1.7] text-ink-2'
export const POLICY_LINK =
  'text-plum border-b border-plum/30 transition-[border-color] hover:border-plum'

export const MailLink: FC<{ email: string }> = ({ email }) => (
  <a href={`mailto:${email}`} dir="ltr" className={POLICY_LINK}>
    {email}
  </a>
)

/** Numbered legal sections with a short table of contents on top. */
const PolicySections: FC<{ sections: PolicySection[] }> = ({ sections }) => (
  <div className="max-w-[760px] mb-16">
    <nav
      aria-labelledby="policy-toc"
      className="mb-11 rounded-[var(--radius)] bg-surface ring-1 ring-inset ring-rule px-5 py-4 sm:px-6"
    >
      <h2 id="policy-toc" className="font-heading font-bold text-[15px] m-0 mb-2 text-ink">
        فهرست
      </h2>
      <ol className="m-0 p-0 list-none grid grid-cols-2 max-[359px]:grid-cols-1 gap-x-4 sm:gap-x-6 text-[13.5px] sm:text-[14px] leading-[1.6]">
        {sections.map((s, i) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              className="inline-flex min-h-11 items-center text-ink-2 hover:text-ink underline-offset-4 hover:underline"
            >
              {toFa(i + 1)}. {s.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
    {sections.map((s, i) => (
      <section
        key={s.id}
        aria-labelledby={s.id}
        className="mb-11 pb-11 border-b border-rule last:border-b-0 last:mb-0"
      >
        <h2
          id={s.id}
          className="font-heading font-bold text-[20px] leading-[1.5] text-ink m-0 mb-3.5 scroll-mt-28"
        >
          {toFa(i + 1)}. {s.title}
        </h2>
        {s.body}
      </section>
    ))}
  </div>
)

export default PolicySections
