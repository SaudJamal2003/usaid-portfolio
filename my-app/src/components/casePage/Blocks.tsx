import type { CSSProperties } from 'react'
import type { CaseStudyPage, ImpactItem } from '../../content/caseStudies/types'
import { DRAFT } from './draft'
import { Missing } from './Media'
import { has, readingMinutes } from './sections'

/* The skimmable parts of a case study: the facts strip, "The short
   version", the numbered rule cards and the impact cards. */

const FACTS = [
  ['role', 'Role'],
  ['timeline', 'Timeline'],
  ['scope', 'Scope'],
  ['client', 'Client'],
] as const

export function Facts({ facts }: { facts: CaseStudyPage['facts'] }) {
  const shown = FACTS.filter(([key]) => DRAFT || has(facts[key]))
  if (!shown.length) return null
  return (
    <dl className="mt-6 grid grid-cols-2 border-b border-hairline md:grid-cols-[repeat(var(--facts),minmax(0,1fr))]" style={{ '--facts': shown.length } as CSSProperties}>
      {shown.map(([key, label]) => (
        <div key={key} className="border-t border-hairline py-3 pe-4 only:col-span-full md:border-l md:ps-5 md:first:border-l-0 md:first:ps-0">
          <dt className="text-[13px] leading-5 text-ink-2">{label}</dt>
          <dd className="mt-0.5 text-[15px] leading-6 text-ink">{has(facts[key]) ? facts[key] : <Missing label="Empty" className="mt-1" />}</dd>
        </div>
      ))}
    </dl>
  )
}

const SHORT = [
  ['problem', 'Problem'],
  ['solution', 'Solution'],
  ['impact', 'Predicted impact'],
] as const

export function ShortVersion({ page }: { page: CaseStudyPage }) {
  const shown = SHORT.filter(([key]) => DRAFT || has(page.tldr[key]))
  if (!shown.length) return null
  const minutes = readingMinutes(page)
  return (
    <section aria-labelledby="short-title" className="mt-6 md:mt-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 id="short-title" className="font-serif text-[24px] leading-8 text-ink">
          The short version
        </h2>
        <p className="rounded-full border border-hairline-strong px-3 py-1 text-[13px] leading-4 text-ink-2">
          About {minutes} {minutes === 1 ? 'minute' : 'minutes'}
        </p>
      </div>
      <div className="mt-3 grid gap-4 md:mt-4 md:grid-cols-[1fr_1.25fr_1fr] md:gap-7">
        {shown.map(([key, label]) => (
          <div key={key}>
            <h3 className="text-[14px] font-semibold leading-5 text-accent-text">{label}</h3>
            {has(page.tldr[key]) ? <p className="mt-1 text-[16px] leading-[25px] text-ink md:mt-2">{page.tldr[key]}</p> : <Missing label="Empty" className="mt-2" />}
          </div>
        ))}
      </div>
    </section>
  )
}

export function RuleCards({ rules }: { rules: CaseStudyPage['rules'] }) {
  return (
    <ol className="grid max-w-[860px] gap-3 min-[720px]:grid-cols-2">
      {rules.map((r, i) => (
        <li key={r.rule} className="cs-card rounded-[14px] border-[0.5px] border-hairline-strong bg-surface p-5">
          <p aria-hidden="true" className="font-serif text-[40px] leading-none tabular-nums text-accent-text">
            {String(i + 1).padStart(2, '0')}
          </p>
          <h3 className="mt-4 text-[17px] font-semibold leading-6 text-ink">{r.rule}</h3>
          {r.why && <p className="mt-2 text-[15px] leading-6 text-ink-2">{r.why}</p>}
        </li>
      ))}
    </ol>
  )
}

export function ImpactCards({ items }: { items: ImpactItem[] }) {
  return (
    <>
      {items.every((item) => item.kind !== 'measured') && <p className="-mt-3 text-[14px] leading-6 text-ink-2">Predicted from the design. Not measured yet.</p>}
      <ul className="grid max-w-[860px] gap-3 min-[720px]:grid-cols-2">
        {items.map((item) => {
          const measured = item.kind === 'measured'
          return (
            <li key={item.headline} className="cs-card rounded-[14px] bg-raised p-5">
              <div className="flex items-center justify-between gap-3">
                <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 text-accent-text">
                  <path d="M5 15 15 5M7 5h8v8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="rounded-full border border-hairline-strong px-2.5 py-0.5 text-[12px] font-medium leading-4 text-ink-2">{measured ? 'Measured' : 'Predicted'}</span>
              </div>
              <h3 className="mt-3 text-[17px] font-semibold leading-6 text-ink">{item.headline}</h3>
              {measured && has(item.value) && has(item.source) && (
                <p className="mt-2 text-[14px] leading-5 text-ink-2">
                  <span className="block font-serif text-[32px] leading-none text-ink">{item.value}</span>
                  Source: {item.source}
                </p>
              )}
              <p className="mt-2 text-[15px] leading-6 text-ink-2">
                <span className="font-medium text-ink">Why: </span>
                {item.why}
              </p>
              <p className="mt-2 text-[15px] leading-6 text-ink-2">
                <span className="font-medium text-ink">How I would measure it: </span>
                {item.measure}
              </p>
            </li>
          )
        })}
      </ul>
    </>
  )
}
