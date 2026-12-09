import { useContext, useEffect, useMemo, useState, type MouseEvent, type ReactNode } from 'react'
import { caseStudies, caseStudyHref } from '../../content/site'
import { findCasePage } from '../../content/caseStudies/registry'
import type { CaseMedia, CaseStudyPage } from '../../content/caseStudies/types'
import { ChromeContext } from '../../mode/chromeContext'
import { PageFooter, PageHeader } from '../../mode/chrome'
import { ReadingProgress } from '../shared/ReadingProgress'
import { handleLinkClick, type EntryState } from '../../router'
import { Facts, ImpactCards, RuleCards, ShortVersion } from './Blocks'
import { DRAFT } from './draft'
import { Gallery } from './Gallery'
import { Gate } from './Gate'
import { applyHead, pageTitle } from './head'
import { Figure, Lightbox, Missing, Mount } from './Media'
import { Reaction } from './Reaction'
import { ALL_SECTIONS, filledSections, has, letter, missingContent, navLabel, pageImages, paragraphs, sectionTitle, solutionShows, type SectionId } from './sections'
import { JumpMenu, SectionNav } from './SectionNav'

/* The case study page, one template for every project, filled from its
   typed data (content/caseStudies/<slug>.ts). A skim gets the problem, the
   solution and the expected impact from the first two screens; the rest
   supports them.

     hero (back link, title, summary, chips, cover), the facts strip and
     "The short version"
     01 Before, 02 The problem, 03 Design rules, 04 The solution (a, b,
     c ... and "All screens"), 05 What I expect this to change, 06 The
     system, 07 How I built it, 08 Outcome, 09 Reflection; then View next

   A part with no confirmed content is left out, and the numbers close up.
   The draft view (development only, ?draft=1) shows every part, with
   dashed placeholders for what's empty and a checklist of it on top.

   The same page in every mode, through tokens; sketch adds its ink frames
   and rings through ChromeContext (Ink) and its type through sketch.css.
   Only the pixel reaction and the cover's loop move, and both can be
   stopped. */

const P = 'text-[17px] leading-7 text-ink-2'
const H3 = 'font-serif text-[20px] leading-7 text-ink'
const CHIP = 'rounded-[7px] px-2 py-[3px] text-[12px] font-medium leading-4'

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

/** A paragraph with a bold lead-in, split if long. */
function Labelled({ label, text }: { label: string; text: string }) {
  const [first, ...rest] = paragraphs(text)
  return (
    <>
      <p className={`max-w-[760px] ${P}`}>
        <span className="font-medium text-ink">{label}: </span>
        {first}
      </p>
      {rest.map((t) => (
        <p key={t} className={`max-w-[760px] ${P}`}>
          {t}
        </p>
      ))}
    </>
  )
}

function Section({ id, n, title, children }: { id: SectionId; n: number; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-28 border-t border-hairline pt-10">
      <p aria-hidden="true" className="text-[13px] leading-5 tabular-nums text-accent-text">
        {String(n + 1).padStart(2, '0')}
      </p>
      <h2 id={`${id}-title`} className="mt-2 font-serif text-[clamp(28px,2.8vw,36px)] leading-[1.15] text-ink">
        {title}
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

/** The facts that are not in the top strip. */
function MoreFacts({ facts }: { facts: CaseStudyPage['facts'] }) {
  const shown = (
    [
      ['team', 'Team'],
      ['tools', 'Tools'],
      ['status', 'Status'],
    ] as const
  ).filter(([key]) => DRAFT || has(facts[key]))
  if (!shown.length) return null
  return (
    <dl className="grid max-w-[760px] gap-4 min-[720px]:grid-cols-2">
      {shown.map(([key, label]) => (
        <div key={key} className="border-t border-hairline pt-3">
          <dt className="text-[13px] leading-5 text-ink-2">{label}</dt>
          <dd className="mt-0.5 text-[15px] leading-6 text-ink">{has(facts[key]) ? facts[key] : <Missing label="Empty" className="mt-1" />}</dd>
        </div>
      ))}
    </dl>
  )
}

function NextCards({ page }: { page: CaseStudyPage }) {
  const cards = page.next
    .map((slug) => caseStudies.find((c) => c.slug === slug))
    .filter((c) => c && c.status === 'case-study' && findCasePage(c.slug)?.published)
    .slice(0, 2)
  if (!cards.length) return DRAFT ? <Missing label="View next: hidden until another case study is published and live" className="mt-16" /> : null
  return (
    <section aria-labelledby="next-title" className="mt-20 border-t border-hairline pt-10">
      <h2 id="next-title" className="font-serif text-[clamp(28px,2.8vw,36px)] leading-[1.15] text-ink">
        View next
      </h2>
      <ul className="mt-6 grid gap-3 min-[720px]:grid-cols-2">
        {cards.map((card, i) => {
          if (!card) return null
          const href = caseStudyHref(card)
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

/* "All work": from the home page or /work, it goes back in history, so the
   grid is where it was left (App.tsx restores the scroll); from anywhere
   else (a shared link, a refresh), to /work. */
function backToWork(event: MouseEvent<HTMLAnchorElement>) {
  const from = (history.state as EntryState)?.from
  if ((from === '/' || from === '/work') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
    event.preventDefault()
    history.back()
    return
  }
  handleLinkClick(event, '/work')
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

  const part = (id: SectionId) => ({ id, n: sections.indexOf(id), title: sectionTitle(page, id) })
  const show = (id: SectionId) => sections.includes(id)
  const m = page.inAMinute
  const nav = sections.map((id) => ({ id, label: navLabel(page, id) }))
  const impact = page.impact?.items ?? []
  // The cover is capped at 600px tall, so the short version follows soon.
  const coverWidth = page.cover ? Math.round((600 * page.cover.width) / page.cover.height) : 0

  return (
    <>
      <div className="mx-auto w-full max-w-[1440px] overflow-x-clip bg-bg font-sans text-ink antialiased">
        <PageHeader />
        <ReadingProgress />
        <main id="main" tabIndex={-1} className="outline-none">
          <article className="mx-auto w-full max-w-[1200px] px-6 pb-section pt-8 lg:px-8">
            {DRAFT && <Checklist page={page} />}

            <div className="max-w-[1000px]">
              <a href="/work" onClick={backToWork} className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium text-accent-text underline-offset-4 hover:underline">
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
                  <path d="M10 3.5 5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                All work
              </a>
              <h1 className="mt-2 font-serif text-[clamp(36px,4.6vw,60px)] leading-[1.05] text-ink text-balance">{page.title}</h1>
              {has(page.summary) ? <p className="mt-4 max-w-[760px] text-[17px] leading-7 text-ink-2 md:text-[19px] md:leading-8">{page.summary}</p> : DRAFT && <Missing label="Summary" className="mt-5" />}
              <div className="mt-4">
                <Chips page={page} />
              </div>
            </div>
            <div className="mt-6 md:mt-8" style={{ maxWidth: coverWidth || undefined }}>
              <Figure media={page.cover} index={at(page.cover)} onOpen={openImage} seed={1} eager sizes={`(min-width: ${coverWidth + 80}px) ${coverWidth}px, calc(100vw - 60px)`} />
            </div>
            <Facts facts={page.facts} />
            <ShortVersion page={page} />

            <Gate slug={page.slug} gate={page.gate}>
              <div className="mt-16 xl:grid xl:grid-cols-[200px_minmax(0,1fr)] xl:gap-16">
                <div>
                  <SectionNav items={nav} solutions={solutions} />
                </div>
                <div className="min-w-0">
                  <JumpMenu items={nav} solutions={solutions} />
                  <div className="flex flex-col gap-20">
                    {show('before') && (
                      <Section {...part('before')}>
                        <Prose text={page.before.text} missing="Before: how the current way works" />
                        <Figure media={page.before.image} index={at(page.before.image)} onOpen={openImage} seed={2} />
                      </Section>
                    )}

                    {show('problem') && (
                      <Section {...part('problem')}>
                        <Prose text={page.problem.text} missing={page.problem.parts?.length ? undefined : 'The problem: text'} />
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
                        {page.problem.parts?.map((p) => (
                          <div key={p.title}>
                            <h3 className={H3}>{p.title}</h3>
                            <div className="mt-3">
                              <Prose text={p.text} />
                            </div>
                          </div>
                        ))}
                        {page.problem.reaction ? <Reaction reaction={page.problem.reaction} /> : DRAFT && <Missing label="Optional: a pixel reaction" />}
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
                      <Section {...part('rules')}>
                        {has(page.rulesQuote) && (
                          <blockquote className="max-w-[760px] border-l-2 border-accent-text ps-5 font-serif text-[22px] leading-[1.4] text-ink">{page.rulesQuote}</blockquote>
                        )}
                        {page.rules.length ? <RuleCards rules={page.rules} /> : <Missing label="Design rules: three to five" />}
                      </Section>
                    )}

                    {show('solution') && (
                      <Section {...part('solution')}>
                        {m.designed !== page.tldr.solution && <Prose text={m.designed} />}
                        <div className="flex flex-col gap-14">
                          {DRAFT && solutions.length === 0 && <Missing label="The solution: no parts yet" />}
                          {solutions.map((s, i) => (
                            <section key={s.id} id={`solution-${s.id}`} aria-labelledby={`solution-${s.id}-title`} className="scroll-mt-28">
                              <h3 id={`solution-${s.id}-title`} className="flex items-center gap-3 font-serif text-[clamp(22px,2vw,26px)] leading-8 text-ink">
                                <Letter index={i} />
                                {s.title}
                              </h3>
                              <div className="mt-4 flex flex-col gap-4">
                                {has(s.decision) ? <Prose text={s.decision} /> : DRAFT && <Missing label="The decision, in one paragraph" />}
                                {has(s.options) ? <Labelled label="Options I considered" text={s.options!} /> : DRAFT && <Missing label="Optional: options I considered" />}
                                {has(s.tradeoff) ? <Labelled label="Trade-off" text={s.tradeoff!} /> : DRAFT && <Missing label="Optional: the trade-off" />}
                                {s.images.map((img, k) => (
                                  <Figure key={img.description + k} media={img} index={at(img)} onOpen={openImage} seed={10 + i * 5 + k} className="mt-2" />
                                ))}
                                {DRAFT && s.images.length === 0 && <Missing label="Images: none listed yet" />}
                                {has(s.aside) && <p className="max-w-[760px] text-[14px] italic leading-6 text-ink-2">{s.aside}</p>}
                              </div>
                            </section>
                          ))}
                          {page.gallery?.length ? <Gallery screens={page.gallery} at={at} onOpen={openImage} /> : DRAFT && <Missing label="Optional: All screens" />}
                        </div>
                      </Section>
                    )}

                    {show('impact') && (
                      <Section {...part('impact')}>
                        {impact.length ? <ImpactCards items={impact} /> : <Missing label="Predicted impact: items (headline, why, how I would measure it)" />}
                      </Section>
                    )}

                    {show('system') && (
                      <Section {...part('system')}>
                        <Prose text={page.system.text} missing="The system: text" />
                        <Figure media={page.system.image} index={at(page.system.image)} onOpen={openImage} seed={90} />
                      </Section>
                    )}

                    {show('build') && (
                      <Section {...part('build')}>
                        <Prose text={page.build.text} missing="How I built it: text" />
                        {m.owned.length > 0 ? (
                          <div>
                            <h3 className={H3}>What I owned</h3>
                            <ol className={`mt-3 list-decimal ps-5 ${P} marker:text-accent-text`}>
                              {m.owned.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ol>
                          </div>
                        ) : (
                          DRAFT && <Missing label="What I owned: a numbered list" />
                        )}
                        <MoreFacts facts={page.facts} />
                      </Section>
                    )}

                    {show('outcome') && (
                      <Section {...part('outcome')}>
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
                        {m.outcome !== page.outcome.text && <Prose text={m.outcome} />}
                      </Section>
                    )}

                    {show('reflection') && (
                      <Section {...part('reflection')}>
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

