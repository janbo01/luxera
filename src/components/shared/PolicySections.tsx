import { useEffect, useState, type FC, type ReactNode } from 'react'
import { toFa } from '../../utils/format'
import Breadcrumb from './Breadcrumb'
import Icon from '../icons/Icon'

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

/** The section whose top has most recently scrolled past the header, for the contents list. */
function useActiveSection(ids: string[]): string {
  const [active, setActive] = useState(ids[0] ?? '')
  // A string key, so a fresh array on each render doesn't re-subscribe.
  const key = ids.join('|')
  useEffect(() => {
    const ids = key.split('|')
    let frame = 0
    const update = () => {
      frame = 0
      let current = ids[0]
      for (const id of ids) {
        const el = document.getElementById(`sec-${id}`)
        if (el && el.getBoundingClientRect().top <= 160) current = id
      }
      // At the very bottom the last short sections can never reach the line; mark the last one.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = ids[ids.length - 1]
      }
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [key])
  return active
}

/** Numbered legal sections beside a contents list that stays in view on wide screens. */
const PolicySections: FC<{ sections: PolicySection[] }> = ({ sections }) => {
  const ids = sections.map((s) => s.id)
  const active = useActiveSection(ids)

  return (
    <div className="grid grid-cols-[280px_minmax(0,1fr)] gap-[clamp(24px,4vw,64px)] items-start max-[960px]:grid-cols-1">
      <nav
        aria-labelledby="policy-toc"
        className="sticky top-[110px] max-[960px]:static rounded-[var(--radius-lg)] bg-surface ring-1 ring-rule p-5"
      >
        <h2
          id="policy-toc"
          className="flex items-center gap-2 font-heading font-bold text-[15px] m-0 mb-3 text-ink"
        >
          <Icon name="invoice" size={16} className="text-copper-dark" />
          فهرست مطالب
        </h2>
        <ol className="m-0 p-0 list-none flex flex-col max-[960px]:grid max-[960px]:grid-cols-2 max-[480px]:grid-cols-1 max-[960px]:gap-x-4">
          {sections.map((s, i) => {
            const on = active === s.id
            return (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  aria-current={on ? 'location' : undefined}
                  className={`flex items-center gap-3 min-h-11 px-2.5 -mx-2.5 rounded-[var(--radius-sm)] text-[14px] leading-[1.5] transition-colors duration-[var(--dur-fast)] ${
                    on
                      ? 'bg-copper/10 text-ink font-medium'
                      : 'text-ink-2 hover:text-ink hover:bg-bg'
                  }`}
                >
                  <span
                    className={`w-6 h-6 shrink-0 rounded-full grid place-items-center text-[12px] [font-feature-settings:'tnum'] transition-colors duration-[var(--dur-fast)] ${
                      on ? 'bg-copper-dark text-bg' : 'bg-bg ring-1 ring-rule text-muted'
                    }`}
                  >
                    {toFa(i + 1)}
                  </span>
                  {s.title}
                </a>
              </li>
            )
          })}
        </ol>
      </nav>

      <div className="flex flex-col gap-[clamp(12px,1.4vw,18px)] min-w-0">
        {sections.map((s, i) => (
          <section
            key={s.id}
            id={`sec-${s.id}`}
            aria-labelledby={s.id}
            className="bg-surface ring-1 ring-rule rounded-[var(--radius-lg)] p-[clamp(20px,3vw,36px)]"
          >
            <h2
              id={s.id}
              className="flex items-center gap-3.5 font-heading font-bold text-[clamp(18px,1.8vw,22px)] leading-[1.4] text-ink m-0 mb-4 scroll-mt-28"
            >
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
        <h1 className="font-heading font-bold text-[clamp(32px,4.4vw,54px)] leading-[1.15] m-0 text-ink [text-wrap:balance] [&_em]:not-italic [&_em]:font-normal [&_em]:text-copper-dark">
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
            خلاصه در یک نگاه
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

      <aside className="mt-[clamp(28px,3.5vw,48px)] rounded-[var(--radius-lg)] bg-ink text-bg p-[clamp(22px,3vw,36px)] flex items-center justify-between gap-6 max-[640px]:flex-col max-[640px]:items-start">
        <div className="flex flex-col gap-1.5">
          <h2 className="font-heading font-bold text-[clamp(18px,2vw,22px)] m-0">
            سوالی باقی مانده؟
          </h2>
          <p className="m-0 text-[14.5px] leading-[1.8] opacity-75">
            تیم پشتیبانی لوکسرا هر روز از ۱۰ تا ۲۲ پاسخگوی شماست.
          </p>
        </div>
        <a
          href="/contact"
          className="inline-flex items-center gap-2.5 min-h-12 px-6 rounded-full bg-bg text-ink text-[15px] font-medium shrink-0 transition-colors duration-[var(--dur-fast)] hover:bg-copper-2 hover:text-bg max-[640px]:w-full max-[640px]:justify-center"
        >
          تماس با ما
          <Icon name="arrow-left" size={16} />
        </a>
      </aside>
    </div>
  </div>
)

export default PolicySections
