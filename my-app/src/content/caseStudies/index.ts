import { dayframe } from './dayframe'
import type { CaseStudyPage } from './types'

/* Every case study page built on the typed template, by slug. Add a
   project: write <slug>.ts in this folder and list it here. The route is
   /work/<slug>; the older pages (Shukar Hai's hand-built one, the block
   pages from snapshot/caseStudies.json) keep their routes. */

const PAGES: CaseStudyPage[] = [dayframe]

export function findCasePage(slug: string): CaseStudyPage | null {
  return PAGES.find((page) => page.slug === slug) ?? null
}

export const casePages = (): readonly CaseStudyPage[] => PAGES
