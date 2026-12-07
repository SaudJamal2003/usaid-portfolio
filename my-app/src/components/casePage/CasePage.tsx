import { useContext, useEffect, useMemo, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { caseStudies } from '../../content/site'
import { findCasePage } from '../../content/caseStudies/registry'
import type { CaseMedia, CaseStudyPage } from '../../content/caseStudies/types'
import { ChromeContext } from '../../mode/chromeContext'
import { PageFooter, PageHeader } from '../../mode/chrome'
import { handleLinkClick, type EntryState } from '../../router'
import { DRAFT } from './draft'
import { Gate } from './Gate'
import { applyHead, pageTitle } from './head'
import { Figure, Lightbox, Missing, Mount } from './Media'
import { ALL_SECTIONS, filledSections, has, letter, missingContent, pageImages, SECTION_LABEL, solutionShows, type SectionId } from './sections'
import { JumpMenu, SectionNav } from './SectionNav'

/* The case study page, one template for every project, filled from its
   typed data (content/caseStudies/<slug>.ts): the summary first, then the
   decisions inside each part of the solution, the outcome and what I'd
   take from it.

     hero (back link, title, summary, chips, cover) and the facts strip
     01 In a minute, 02 Before, 03 The problem, 04 Design rules,
     05 The solution (a, b, c ...), 06 The system, 07 How I built it,
     08 Outcome, 09 Reflection; then View next

   A part with no confirmed content is left out, and the numbers close up.
   The draft view (development only, ?draft=1) shows every part, with
   dashed placeholders for what's empty and a checklist of it on top.

   The same page in every mode, through tokens; sketch adds its ink frames
   and rings through ChromeContext (Ink) and its type through sketch.css.
   Nothing here moves on its own. */

const P = 'text-[17px] leading-7 text-ink-2'
const H3 = 'font-serif text-[20px] leading-7 text-ink'
const CHIP = 'rounded-[7px] px-2 py-[3px] text-[12px] font-medium leading-4'

const paragraphs = (text: string | undefined) => (text ?? '').split(/\n\s*\n/).filter((t) => t.trim())

function Prose({ text, missing }: { text: string | undefined; missing?: string }) {
  if (!has(text)) return DRAFT && missing ? <Missing label={missing} /> : null
  return (
    <div className="flex max-w-[760px] flex-col gap-4">
      {paragraphs(text).map((t) => (
        <p key={t} className={P}>
          {t}
        </p>
      ))}
    </div>
  )
}

function Section({ id, n, children }: { id: SectionId; n: number; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-28 border-t border-hairline pt-10">
      <p aria-hidden="true" className="text-[13px] leading-5 tabular-nums text-accent-text">
        {String(n + 1).padStart(2, '0')}
      </p>
      <h2 id={`${id}-title`} className="mt-2 font-serif text-[clamp(28px,2.8vw,36px)] leading-[1.15] text-ink">
        {SECTION_LABEL[id]}
      </h2>
      <div className="mt-6 flex flex-col gap-8">{children}</div>
    </section>
  )
}

/** A solution's letter: small in the accent; sketch rings it in ink. */
function Letter({ index }: { index: number }) {
  const { Ink } = useContext(ChromeContext)
  return (
    <span aria-hidden="true" className="cs-letter relative inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-hairline-strong text-[15px] leading-none text-accent-text">
      {Ink && <Ink.Circle seed={index * 41 + 3} />}
      {letter(index)}
    </span>
  )
}

function Chips({ page }: { page: CaseStudyPage }) {
  return (
    <ul aria-label="Tags" className="flex flex-wrap gap-1">
      <li className={`cs-chip-name ${CHIP} border border-ink bg-surface text-ink`}>{page.name}</li>
      {page.tags.slice(0, 3).map((tag) => (
        <li key={tag} className={`cs-chip-tag ${CHIP} border border-transparent bg-ink text-bg`}>
          {tag}
        </li>
      ))}
    </ul>
  )
}

const FACTS = [
  ['role', 'Role'],
  ['team', 'Team'],
  ['timeline', 'Timeline'],
  ['tools', 'Tools'],
  ['status', 'Status'],
] as const

function Facts({ facts }: { facts: CaseStudyPage['facts'] }) {
  const shown = FACTS.filter(([key]) => DRAFT || has(facts[key]))
  if (!shown.length) return null
  return (
    <dl
      className="mt-12 grid grid-cols-1 min-[720px]:grid-cols-2 xl:grid-cols-[repeat(var(--facts),minmax(0,1fr))] xl:border-y xl:border-hairline"
      style={{ '--facts': shown.length } as CSSProperties}
    >
      {shown.map(([key, label]) => (
        <div key={key} className="border-t border-hairline py-4 min-[720px]:pe-6 xl:border-t-0 xl:border-l xl:px-5 xl:first:border-l-0 xl:first:ps-0">
          <dt className="text-[13px] leading-5 text-ink-2">{label}</dt>
          <dd className="mt-1 text-[15px] leading-6 text-ink">{has(facts[key]) ? facts[key] : <Missing label="Empty" className="mt-1" />}</dd>
        </div>
      ))}
    </dl>
  )
}

function NextCards({ page }: { page: CaseStudyPage }) {
  const cards = page.next
    .map((slug) => caseStudies.find((c) => c.slug === slug))
    .filter((c) => c && c.status === 'live' && c.href && findCasePage(c.slug)?.published)
    .slice(0, 2)
  if (!cards.length) return DRAFT ? <Missing label="View next: hidden until another case study is published and live" className="mt-16" /> : null
  return (
    <section aria-labelledby="next-title" className="mt-20 border-t border-hairline pt-10">
      <h2 id="next-title" className="font-serif text-[clamp(28px,2.8vw,36px)] leading-[1.15] text-ink">
        View next
      </h2>
      <ul className="mt-6 grid gap-3 min-[720px]:grid-cols-2">
        {cards.map((card, i) => {
          if (!card?.href) return null
          const href = card.href
          return (
            <li key={card.slug}>
              <a href={href} onClick={(e) => handleLinkClick(e, href)} className="block rounded-[14px]">
                <Mount seed={200 + i}>
                  {card.cover ? (
                    <img src={card.cover.src} alt="" width={card.cover.width} height={card.cover.height} loading="lazy" decoding="async" className="block h-auto w-full rounded-[10px]" />
                  ) : (
                    <span className="block aspect-[16/10] rounded-[10px] bg-raised" />
                  )}
                  <span className="absolute inset-x-4 bottom-4 flex flex-wrap gap-1">
                    <span className={`cs-chip-name ${CHIP} border border-ink bg-surface text-ink`}>{card.title}</span>
                    {card.tags.map((tag) => (
                      <span key={tag} className={`cs-chip-tag ${CHIP} border border-transparent bg-ink text-bg`}>
                        {tag}
                      </span>
                    ))}
                  </span>
                </Mount>
              </a>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Checklist({ page }: { page: CaseStudyPage }) {
  const missing = missingContent(page)
  return (
    <aside aria-label="Missing content" className="mb-12 rounded-[12px] border border-dashed border-ink-3 bg-raised p-5 text-[14px] leading-6 text-ink">
      <p className="font-medium">
        Missing content: {missing.filter((m) => !m.optional).length} to fill, {missing.filter((m) => m.optional).length} optional. Draft view, development only;{' '}
        {page.published ? 'published.' : 'not published (unlinked, noindex).'}
      </p>
      <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">
        {missing.map((m) => (
          <li key={m.label} className="text-ink-2">
            {m.optional ? 'Optional: ' : ''}
            {m.label}
          </li>
        ))}
      </ul>
    </aside>
  )
}

/* "Back to work": from the home page, it goes back in history, so the grid
   is where it was left (App.tsx restores the scroll); from anywhere else
   (a shared link), to the home page's work section. */
function backToWork(event: MouseEvent<HTMLAnchorElement>) {
  if ((history.state as EntryState)?.from === '/' && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
    event.preventDefault()
    history.back()
    return
  }
  handleLinkClick(event, '/#work')
}

export function CasePage({ page }: { page: CaseStudyPage }) {
  const sections = useMemo(() => (DRAFT ? ALL_SECTIONS : filledSections(page)), [page])
  const images = useMemo(() => pageImages(page), [page])
  const solutions = DRAFT ? page.solutions : page.solutions.filter(solutionShows)
  const [open, setOpen] = useState(-1)
  const [opener, setOpener] = useState<HTMLElement | null>(null)
  const openImage = (index: number, from: HTMLElement) => {
    setOpener(from)
    setOpen(index)
  }
  const at = (media: CaseMedia | undefined) => (media ? images.findIndex((image) => image === media) : -1)

  useEffect(() => applyHead({ title: pageTitle(page.title), description: page.summary, noindex: !page.published }), [page])

  const n = (id: SectionId) => sections.indexOf(id)
  const show = (id: SectionId) => sections.includes(id)
  const m = page.inAMinute

  return (
    <>
      <div className="mx-auto w-full max-w-[1440px] overflow-x-clip bg-bg font-sans text-ink antialiased">
        <PageHeader />
        <main id="main" tabIndex={-1} className="outline-none">
          <article className="mx-auto w-full max-w-[1200px] px-6 pb-section pt-8 lg:px-8">
            {DRAFT && <Checklist page={page} />}

            <div className="max-w-[920px]">
              <a href="/#work" onClick={backToWork} className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium text-accent-text underline-offset-4 hover:underline">
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
                  <path d="M10 3.5 5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Back to work
              </a>
              <h1 className="mt-4 font-serif text-[clamp(36px,4.6vw,60px)] leading-[1.05] text-ink text-balance">{page.title}</h1>
              {has(page.summary) ? <p className="mt-5 max-w-[760px] text-[19px] leading-8 text-ink-2">{page.summary}</p> : DRAFT && <Missing label="Summary" className="mt-5" />}
              <div className="mt-6">
                <Chips page={page} />
              </div>
            </div>
            <Figure media={page.cover} index={at(page.cover)} onOpen={openImage} seed={1} eager className="mt-12" />
            <Facts facts={page.facts} />

            <Gate slug={page.slug} gate={page.gate}>
              <div className="mt-16 xl:grid xl:grid-cols-[200px_minmax(0,1fr)] xl:gap-16">
                <div>
                  <SectionNav ids={sections} solutions={solutions} />
                </div>
                <div className="min-w-0">
                  <JumpMenu ids={sections} solutions={solutions} />
                  <div className="flex flex-col gap-20">
                    {show('in-a-minute') && (
                      <Section id="in-a-minute" n={n('in-a-minute')}>
                        <div className="grid max-w-[860px] gap-x-12 gap-y-8 min-[720px]:grid-cols-2">
                          {(has(m.problem) || DRAFT) && (
                            <div>
                              <h3 className={H3}>The problem</h3>
                              <div className="mt-2">{has(m.problem) ? <p className={P}>{m.problem}</p> : <Missing label="Empty" />}</div>
                            </div>
                          )}
                          {(has(m.designed) || DRAFT) && (
                            <div>
                              <h3 className={H3}>What I designed</h3>
                              <div className="mt-2">{has(m.designed) ? <p className={P}>{m.designed}</p> : <Missing label="Empty" />}</div>
                            </div>
                          )}
                          {(m.owned.length > 0 || DRAFT) && (
                            <div>
                              <h3 className={H3}>What I owned</h3>
                              <div className="mt-2">
                                {m.owned.length > 0 ? (
                                  <ol className={`list-decimal ps-5 ${P} marker:text-accent-text`}>
                                    {m.owned.map((item) => (
                                      <li key={item}>{item}</li>
                                    ))}
                                  </ol>
                                ) : (
                                  <Missing label="Empty: a numbered list" />
                                )}
                              </div>
                            </div>
                          )}
                          {(has(m.outcome) || DRAFT) && (
                            <div>
                              <h3 className={H3}>Outcome</h3>
                              <div className="mt-2">{has(m.outcome) ? <p className={P}>{m.outcome}</p> : <Missing label="Empty" />}</div>
                            </div>
                          )}
                        </div>
                      </Section>
                    )}

                    {show('before') && (
                      <Section id="before" n={n('before')}>
                        <Prose text={page.before.text} missing="Before: how the current way works" />
                        <Figure media={page.before.image} index={at(page.before.image)} onOpen={openImage} seed={2} />
                      </Section>
                    )}

                    {show('problem') && (
                      <Section id="problem" n={n('problem')}>
                        <Prose text={page.problem.text} missing="The problem: text" />
                        {(page.problem.points ?? []).some(has) && (
                          <ol className={`flex max-w-[760px] list-decimal flex-col gap-2 ps-6 ${P} marker:tabular-nums marker:text-accent-text`}>
                            {(page.problem.points ?? []).filter(has).map((point) => (
                              <li key={point} className="ps-1">
                                {point}
                              </li>
                            ))}
                          </ol>
                        )}
                        <Prose text={page.problem.closing} />
                        {page.problem.quote && has(page.problem.quote.text) ? (
                          <figure className="max-w-[760px] border-l-2 border-accent-text ps-5">
                            <blockquote className="font-serif text-[24px] leading-[1.35] text-ink">{page.problem.quote.text}</blockquote>
                            {page.problem.quote.cite && <figcaption className="mt-3 text-[14px] text-ink-2">{page.problem.quote.cite}</figcaption>}
                          </figure>
                        ) : (
                          DRAFT && <Missing label="Optional: a pull quote" />
                        )}
                      </Section>
                    )}

                    {show('rules') && (
                      <Section id="rules" n={n('rules')}>
                        {page.rules.length ? (
                          <ol className="flex max-w-[760px] flex-col gap-5">
                            {page.rules.map((r, i) => (
                              <li key={r.rule} className="grid grid-cols-[28px_minmax(0,1fr)] gap-x-3">
                                <span aria-hidden="true" className="text-[17px] leading-7 tabular-nums text-accent-text">
                                  {i + 1}.
                                </span>
                                <p className={P}>
                                  <strong className="font-semibold text-ink">{r.rule}</strong>
                                  {r.why && <> {r.why}</>}
                                </p>
                              </li>
                            ))}
                          </ol>
                        ) : (
                          <Missing label="Design rules: three to five" />
                        )}
                      </Section>
                    )}

                    {show('solution') && (
                      <Section id="solution" n={n('solution')}>
                        <div className="flex flex-col gap-14">
                          {DRAFT && solutions.length === 0 && <Missing label="The solution: no parts yet" />}
                          {solutions.map((s, i) => (
                            <section key={s.id} id={`solution-${s.id}`} aria-labelledby={`solution-${s.id}-title`} className="scroll-mt-28">
                              <h3 id={`solution-${s.id}-title`} className="flex items-center gap-3 font-serif text-[clamp(22px,2vw,26px)] leading-8 text-ink">
                                <Letter index={i} />
                                {s.title}
                              </h3>
                              <div className="mt-4 flex flex-col gap-4">
                                {has(s.decision) ? <p className={`max-w-[760px] ${P}`}>{s.decision}</p> : DRAFT && <Missing label="The decision, in one paragraph" />}
                                {has(s.options) ? (
                                  <p className={`max-w-[760px] ${P}`}>
                                    <span className="font-medium text-ink">Options I considered: </span>
                                    {s.options}
                                  </p>
                                ) : (
                                  DRAFT && <Missing label="Optional: options I considered" />
                                )}
                                {has(s.tradeoff) ? (
                                  <p className={`max-w-[760px] ${P}`}>
                                    <span className="font-medium text-ink">Trade-off: </span>
                                    {s.tradeoff}
                                  </p>
                                ) : (
                                  DRAFT && <Missing label="Optional: the trade-off" />
                                )}
                                {s.images.map((img, k) => (
                                  <Figure key={img.description + k} media={img} index={at(img)} onOpen={openImage} seed={10 + i * 5 + k} className="mt-2" />
                                ))}
                                {DRAFT && s.images.length === 0 && <Missing label="Images: none listed yet" />}
                              </div>
                            </section>
                          ))}
                        </div>
                      </Section>
                    )}

                    {show('system') && (
                      <Section id="system" n={n('system')}>
                        <Prose text={page.system.text} missing="The system: text" />
                        <Figure media={page.system.image} index={at(page.system.image)} onOpen={openImage} seed={90} />
                      </Section>
                    )}

                    {show('build') && (
                      <Section id="build" n={n('build')}>
                        <Prose text={page.build.text} missing="How I built it: text" />
                      </Section>
                    )}

                    {show('outcome') && (
                      <Section id="outcome" n={n('outcome')}>
                        {page.outcome.stats.length > 0 && (
                          <dl className="grid max-w-[860px] gap-6 min-[720px]:grid-cols-3">
                            {page.outcome.stats.map((s) => (
                              <div key={s.label} className="flex flex-col-reverse gap-1">
                                <dt className="text-[14px] leading-5 text-ink-2">{s.label}</dt>
                                <dd className="font-serif text-[clamp(40px,4vw,52px)] leading-none tabular-nums text-ink">{s.value}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                        {DRAFT && page.outcome.stats.length === 0 && <Missing label="Optional: stats, only with real numbers" />}
                        <Prose text={page.outcome.text} missing="Outcome: a plain sentence" />
                      </Section>
                    )}

                    {show('reflection') && (
                      <Section id="reflection" n={n('reflection')}>
                        <Prose text={page.reflection.filter(has).join('\n\n')} missing="Reflection: two or three short paragraphs" />
                      </Section>
                    )}
                  </div>
                  <NextCards page={page} />
                </div>
              </div>
            </Gate>
          </article>
        </main>
      </div>
      <PageFooter />
      <Lightbox images={images} open={open} onChange={setOpen} opener={opener} />
    </>
  )
}

