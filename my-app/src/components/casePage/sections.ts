import type { CaseMedia, CaseStudyPage } from '../../content/caseStudies/types'

/* Which parts of a case study page have content, for the page itself, its
   section nav and the draft view's checklist. */

export const has = (text: string | undefined) => !!text && text.trim().length > 0
export const hasMedia = (media: CaseMedia | undefined): media is CaseMedia & { src: string } => !!media?.src

export type SectionId = 'in-a-minute' | 'before' | 'problem' | 'rules' | 'solution' | 'system' | 'build' | 'outcome' | 'reflection'

export const SECTION_LABEL: Record<SectionId, string> = {
  'in-a-minute': 'In a minute',
  before: 'Before',
  problem: 'The problem',
  rules: 'Design rules',
  solution: 'The solution',
  system: 'The system',
  build: 'How I built it',
  outcome: 'Outcome',
  reflection: 'Reflection',
}

export const solutionShows = (s: CaseStudyPage['solutions'][number]) => has(s.decision) || s.images.some(hasMedia)

/** The sections with something in them, in page order. */
export function filledSections(p: CaseStudyPage): SectionId[] {
  const filled: Record<SectionId, boolean> = {
    'in-a-minute': has(p.inAMinute.problem) || has(p.inAMinute.designed) || p.inAMinute.owned.length > 0 || has(p.inAMinute.outcome),
    before: has(p.before.text) || hasMedia(p.before.image),
    problem: has(p.problem.text) || (p.problem.points ?? []).some(has) || has(p.problem.closing) || has(p.problem.quote?.text),
    rules: p.rules.length > 0,
    solution: p.solutions.some(solutionShows),
    system: has(p.system.text) || hasMedia(p.system.image),
    build: has(p.build.text),
    outcome: p.outcome.stats.length > 0 || has(p.outcome.text),
    reflection: p.reflection.some(has),
  }
  return (Object.keys(SECTION_LABEL) as SectionId[]).filter((id) => filled[id])
}

export const ALL_SECTIONS = Object.keys(SECTION_LABEL) as SectionId[]

/** Every empty slot, for the draft view's checklist. */
export function missingContent(p: CaseStudyPage): { label: string; optional?: boolean }[] {
  const out: { label: string; optional?: boolean }[] = []
  const need = (ok: boolean, label: string, optional = false) => {
    if (!ok) out.push({ label, optional })
  }
  const image = (m: CaseMedia | undefined, label: string) => need(hasMedia(m), `${label}: image${m ? ` (${m.description})` : ''}`)
  need(has(p.summary), 'Summary')
  image(p.cover, 'Cover')
  for (const key of ['role', 'team', 'timeline', 'tools', 'status'] as const) need(has(p.facts[key]), `Facts: ${key}`)
  need(has(p.inAMinute.problem), 'In a minute: the problem')
  need(has(p.inAMinute.designed), 'In a minute: what I designed')
  need(p.inAMinute.owned.length > 0, 'In a minute: what I owned')
  need(has(p.inAMinute.outcome), 'In a minute: outcome')
  need(has(p.before.text), 'Before: text')
  image(p.before.image, 'Before')
  need(has(p.problem.text), 'The problem: text')
  need(has(p.problem.quote?.text), 'The problem: pull quote', true)
  need(p.rules.length >= 3, `Design rules: ${p.rules.length} of 3 to 5`)
  need(p.solutions.length > 0, 'The solution: parts')
  p.solutions.forEach((s, i) => {
    const name = `Solution ${letter(i)} (${s.title})`
    need(has(s.decision), `${name}: decision`)
    need(has(s.options), `${name}: options I considered`, true)
    need(has(s.tradeoff), `${name}: trade-off`, true)
    if (s.images.length === 0) need(false, `${name}: images`)
    s.images.forEach((m) => image(m, name))
  })
  need(has(p.system.text), 'The system: text')
  image(p.system.image, 'The system')
  need(has(p.build.text), 'How I built it: text')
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
  const all = [p.cover, p.before.image, ...p.solutions.filter(solutionShows).flatMap((s) => s.images), p.system.image]
  return all.filter(hasMedia).filter((m) => !m.video)
}
