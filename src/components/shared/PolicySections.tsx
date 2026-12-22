import type { FC, ReactNode } from 'react'
import ContactCta from './ContactCta'
import { toFa } from '../../utils/format'
import Breadcrumb from './Breadcrumb'
import Icon from '../icons/Icon'
import { SUPPORT_HOURS_FA } from '../../data/support'

export interface PolicySection {
  id: string
  title: string
  body: ReactNode
}

/** A short plain-language promise shown above the full text. */
export interface PolicyHighlight {
  icon: string
  title: string
  body: string
}

export const POLICY_P = 'text-[15px] leading-[1.95] text-ink-2 m-0 mb-3 last:mb-0'
export const POLICY_UL = 'm-0 my-3 p-0 list-none flex flex-col gap-2.5'
export const POLICY_LI =
  "relative ps-6 text-[15px] leading-[1.8] text-ink-2 before:content-[''] before:absolute before:start-1 before:top-[0.72em] before:w-1.5 before:h-1.5 before:rounded-full before:bg-copper/60"
export const POLICY_LINK =
  'text-plum border-b border-plum/30 transition-[border-color] duration-[var(--dur-fast)] hover:border-plum'

export const MailLink: FC<{ email: string }> = ({ email }) => (
  <a href={`mailto:${email}`} dir="ltr" className={POLICY_LINK}>
    {email}
  </a>
)

/** `current`: mark the first entry, for the list PolicyTocSpy keeps in step with the page. */
const TocList: FC<{ sections: PolicySection[]; current?: boolean }> = ({
  sections,
  current = false,
}) => (
  <ol className="m-0 p-0 list-none flex flex-col">
    {sections.map((s, i) => (
      <li key={s.id}>
        <a
          href={`#${s.id}`}
          aria-current={current && i === 0 ? 'location' : undefined}
          className="group flex items-center gap-3 min-h-11 px-2.5 -mx-2.5 rounded-[var(--radius-sm)] text-[14px] leading-[1.5] transition-colors duration-[var(--dur-fast)] text-ink-2 hover:text-ink hover:bg-bg aria-[current=location]:bg-copper/10 aria-[current=location]:text-ink aria-[current=location]:font-medium"
        >
          <span className="w-6 h-6 shrink-0 rounded-full grid place-items-center text-[12px] [font-feature-settings:'tnum'] transition-colors duration-[var(--dur-fast)] bg-bg ring-1 ring-rule text-muted group-aria-[current=location]:bg-copper-dark group-aria-[current=location]:text-bg group-aria-[current=location]:ring-0">
            {toFa(i + 1)}
          </span>
          {s.title}
        </a>
      </li>
    ))}
  </ol>
)

/**
 * Numbered legal sections beside a contents list that stays in view on wide screens.
 * Static markup: the pages render without hydrating. PolicyTocSpy (a small island next to the
 * page) moves aria-current through the list as you scroll, and the styles key off it; the
 * first entry is current in the HTML, as it is at the top of the page.
 */
const PolicySections: FC<{ sections: PolicySection[] }> = ({ sections }) => {
  return (
    <div className="grid grid-cols-[280px_minmax(0,1fr)] gap-[clamp(24px,4vw,64px)] items-start max-[960px]:grid-cols-1">
      {/* Phones and tablets: folded, so the text itself starts within the first screens. */}
      <details className="group min-[961px]:hidden rounded-[var(--radius-lg)] bg-surface ring-1 ring-rule">
        <summary className="flex items-center gap-2 min-h-14 px-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden font-heading font-bold text-[15px] text-ink">
          <Icon name="invoice" size={16} className="text-copper-dark" />
          فهرست مطالب
          <Icon
            name="chevron-down"
            size={15}
            className="ms-auto text-muted transition-transform duration-[var(--dur-fast)] group-open:rotate-180"
          />
        </summary>
        <nav aria-label="فهرست مطالب" className="px-5 pb-4">
          <TocList sections={sections} />
        </nav>
      </details>

      <nav
        aria-labelledby="policy-toc"
        className="max-[960px]:hidden sticky top-[110px] rounded-[var(--radius-lg)] bg-surface ring-1 ring-rule p-5"
      >
        <h2
          id="policy-toc"
          className="flex items-center gap-2 font-heading font-bold text-[15px] m-0 mb-3 text-ink"
        >
          <Icon name="invoice" size={16} className="text-copper-dark" />
          فهرست مطالب
        </h2>
        <TocList sections={sections} current />
      </nav>

      <div className="flex flex-col gap-[clamp(12px,1.4vw,18px)] min-w-0">
        {sections.map((s, i) => (
          <section
            key={s.id}
            id={`sec-${s.id}`}
            aria-labelledby={s.id}
            className="bg-surface ring-1 ring-rule rounded-[var(--radius-lg)] p-[clamp(20px,3vw,36px)]"
          >
            <h2 id={s.id} className="flex items-center gap-3.5 t-h3 text-ink m-0 mb-4 scroll-mt-28">
              <span
                aria-hidden="true"
                className="w-9 h-9 shrink-0 rounded-full bg-copper/10 text-copper-dark grid place-items-center text-[14px] [font-feature-settings:'tnum']"
              >
                {toFa(i + 1)}
              </span>
              {s.title}
            </h2>
            {s.body}
          </section>
        ))}
      </div>
    </div>
  )
}

interface PolicyPageProps {
  crumb: string
  kicker: string
  title: ReactNode
  lead: string
  updated: string
  highlights?: PolicyHighlight[]
  sections: PolicySection[]
}

/** The whole legal page: header, plain-language highlights, then the full text. */
export const PolicyPage: FC<PolicyPageProps> = ({
  crumb,
  kicker,
  title,
  lead,
  updated,
  highlights,
  sections,
}) => (
  <div className="pb-[clamp(56px,7vw,100px)]">
    <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: crumb }]} />
    <div className="max-w-[var(--maxw)] mx-auto px-[var(--pad)]">
      <header className="pt-6 md:pt-10 pb-[clamp(28px,3.5vw,48px)] flex flex-col items-start gap-4 max-w-[760px] animate-rise">
        <span className="kicker">{kicker}</span>
        <h1 className="t-display m-0 text-ink [&_em]:not-italic [&_em]:font-normal [&_em]:text-copper-dark">
          {title}
        </h1>
        <p className="m-0 text-ink-2 text-[16px] leading-[1.95] max-w-[60ch]">{lead}</p>
        <span className="inline-flex items-center gap-2 min-h-9 px-3.5 rounded-full bg-surface ring-1 ring-rule text-[13px] text-muted">
          <Icon name="clock" size={14} />
          آخرین به‌روزرسانی: {updated}
        </span>
      </header>

      {highlights && highlights.length > 0 && (
        <section aria-labelledby="policy-glance" className="mb-[clamp(32px,4vw,56px)]">
          <h2 id="policy-glance" className="sr-only">
            نکات اصلی
          </h2>
          <ul className="m-0 p-0 list-none grid grid-cols-4 max-[1100px]:grid-cols-2 max-[560px]:grid-cols-1 gap-[clamp(12px,1.4vw,18px)]">
            {highlights.map((h) => (
              <li
                key={h.title}
                className="section-band ring-1 ring-rule rounded-[var(--radius-lg)] p-5 flex flex-col gap-3 max-[560px]:flex-row max-[560px]:items-start max-[560px]:gap-4 max-[560px]:p-4"
              >
                <span className="w-11 h-11 shrink-0 rounded-full bg-surface ring-1 ring-copper/20 grid place-items-center text-copper-dark">
                  <Icon name={h.icon} size={19} />
                </span>
                <div className="flex flex-col gap-1.5 min-w-0">
                  <h3 className="font-heading font-bold text-[16px] leading-[1.4] m-0 text-ink">
                    {h.title}
                  </h3>
                  <p className="m-0 text-[13.5px] leading-[1.75] text-ink-2">{h.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <PolicySections sections={sections} />

      <ContactCta title="توضیح بیشتری می‌خواهید؟" className="mt-[clamp(28px,3.5vw,48px)]">
        تیم پشتیبانی لوکسرا هر روز از {SUPPORT_HOURS_FA} پاسخگوی شماست.
      </ContactCta>
    </div>
  </div>
)

export default PolicySections
