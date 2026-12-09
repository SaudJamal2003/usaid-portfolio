import type { CaseMedia, CaseStudyPage, SectionId } from '../../content/caseStudies/types'

/* Which parts of a case study page have content, for the page itself, its
   section nav and the draft view's checklist. */

export type { SectionId }

export const has = (text: string | undefined) => !!text && text.trim().length > 0
export const hasMedia = (media: CaseMedia | undefined): media is CaseMedia & { src: string } => !!media?.src

/** Each section's name in the section list. */
export const SECTION_LABEL: Record<SectionId, string> = {
  before: 'Before',
  problem: 'The problem',
  rules: 'Design rules',
  solution: 'The solution',
  impact: 'Predicted impact',
  system: 'The system',
  build: 'How I built it',
  outcome: 'Outcome',
  reflection: 'Reflection',
}

export const navLabel = (p: CaseStudyPage, id: SectionId) => p.headings?.[id]?.nav ?? SECTION_LABEL[id]
/** The section's h2. */
export const sectionTitle = (p: CaseStudyPage, id: SectionId) => p.headings?.[id]?.title ?? (id === 'impact' ? 'What I expect this to change' : SECTION_LABEL[id])

export const solutionShows = (s: CaseStudyPage['solutions'][number]) => has(s.decision) || s.images.some(hasMedia)

/** The sections with something in them, in page order. */
export function filledSections(p: CaseStudyPage): SectionId[] {
  const filled: Record<SectionId, boolean> = {
    before: has(p.before.text) || hasMedia(p.before.image),
    problem: has(p.problem.text) || (p.problem.points ?? []).some(has) || has(p.problem.closing) || has(p.problem.quote?.text) || !!p.problem.parts?.length,
    rules: p.rules.length > 0,
    solution: p.solutions.some(solutionShows),
    impact: !!p.impact?.items.length,
    system: has(p.system.text) || hasMedia(p.system.image),
    build: has(p.build.text) || p.inAMinute.owned.length > 0 || has(p.facts.team) || has(p.facts.tools) || has(p.facts.status),
    outcome: p.outcome.stats.length > 0 || has(p.outcome.text),
    reflection: p.reflection.some(has),
  }
  return ALL_SECTIONS.filter((id) => filled[id])
}

export const ALL_SECTIONS = Object.keys(SECTION_LABEL) as SectionId[]

/* A long block of copy, as written, broken at sentence ends so that no
   paragraph runs much past four lines on a desktop. Blank lines in the
   copy break it too. */
const LONGEST = 300
export function paragraphs(text: string | undefined): string[] {
  const out: string[] = []
  for (const block of (text ?? '').split(/\n\s*\n/).filter((t) => t.trim())) {
    let run = ''
    for (const sentence of block.split(/(?<=[.?]["”]?)\s+(?=["“]?[A-Z0-9])/)) {
      if (run && run.length + sentence.length + 1 > LONGEST) {
        out.push(run)
        run = sentence
      } else run = run ? `${run} ${sentence}` : sentence
    }
    out.push(run)
  }
  return out
}

/** "About N minutes", from the words on the page at 200 a minute. */
export function readingMinutes(p: CaseStudyPage): number {
  const text = [
    p.title,
    p.summary,
    ...Object.values(p.tldr),
    p.before.text,
    p.problem.text,
    ...(p.problem.points ?? []),
    p.problem.closing,
    p.problem.quote?.text,
    ...(p.problem.parts ?? []).flatMap((part) => [part.title, part.text]),
    p.rulesQuote,
    ...p.rules.flatMap((r) => [r.rule, r.why]),
    p.inAMinute.designed === p.tldr.solution ? '' : p.inAMinute.designed,
    ...p.solutions.flatMap((s) => [s.title, s.decision, s.options, s.tradeoff, s.aside]),
    ...(p.impact?.items ?? []).flatMap((i) => [i.headline, i.why, i.measure]),
    p.system.text,
    p.build.text,
    ...p.inAMinute.owned,
    p.outcome.text,
    ...p.reflection,
  ].join(' ')
  return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200))
}

/** Every empty slot, for the draft view's checklist. */
export function missingContent(p: CaseStudyPage): { label: string; optional?: boolean }[] {
  const out: { label: string; optional?: boolean }[] = []
  const need = (ok: boolean, label: string, optional = false) => {
    if (!ok) out.push({ label, optional })
  }
  const image = (m: CaseMedia | undefined, label: string) => need(hasMedia(m), `${label}: image${m ? ` (${m.description})` : ''}`)
  need(has(p.summary), 'Summary')
  image(p.cover, 'Cover')
  for (const key of ['role', 'timeline', 'team', 'tools', 'status'] as const) need(has(p.facts[key]), `Facts: ${key}`)
  for (const key of ['scope', 'client'] as const) need(has(p.facts[key]), `Facts: ${key}`, true)
  need(has(p.tldr.problem), 'The short version: problem')
  need(has(p.tldr.solution), 'The short version: solution')
  need(has(p.tldr.impact), 'The short version: predicted impact')
  need(has(p.before.text), 'Before: text')
  image(p.before.image, 'Before')
  need(has(p.problem.text) || !!p.problem.parts?.length, 'The problem: text')
  need(has(p.problem.quote?.text), 'The problem: pull quote', true)
  need(!!p.problem.reaction, 'The problem: pixel reaction', true)
  need(p.rules.length >= 3, `Design rules: ${p.rules.length} of 3 to 5`)
  need(p.solutions.length > 0, 'The solution: parts')
  p.solutions.forEach((s, i) => {
    const name = `Solution ${letter(i)} (${s.title})`
    need(has(s.decision), `${name}: decision`)
    need(has(s.options), `${name}: options I considered`, true)
    need(has(s.tradeoff), `${name}: trade-off`, true)
    need(has(s.aside), `${name}: one-line aside`, true)
    if (s.images.length === 0) need(false, `${name}: images`)
    s.images.forEach((m) => image(m, name))
  })
  need(!!p.gallery?.length, 'All screens: gallery', true)
  need(!!p.impact?.items.length, 'Predicted impact: items')
  need(has(p.system.text), 'The system: text')
  image(p.system.image, 'The system')
  need(has(p.build.text), 'How I built it: text')
  need(p.inAMinute.owned.length > 0, 'How I built it: what I owned')
  need(p.outcome.stats.length > 0, 'Outcome: stats (real numbers only)', true)
  need(has(p.outcome.text), 'Outcome: text')
  need(p.reflection.some(has), 'Reflection')
  need(p.next.length > 0, 'View next: slugs', true)
  return out
}

export const letter = (i: number) => String.fromCharCode(97 + i)

/** Every image on the page that has a file, in page order: the
    lightbox steps through these. */
export function pageImages(p: CaseStudyPage): (CaseMedia & { src: string })[] {
  const all = [p.cover, p.before.image, ...p.solutions.filter(solutionShows).flatMap((s) => s.images), ...(p.gallery ?? []), p.system.image]
  return all.filter(hasMedia).filter((m) => !m.video)
}
