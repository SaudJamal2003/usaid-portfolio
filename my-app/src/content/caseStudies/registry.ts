import type { CaseStudyPage } from './types'

/* Every typed case study page, by slug: in the case study chunk (and the
   build-time render), never the main bundle. index.ts has the doc. */

const modules = import.meta.glob<CaseStudyPage>(['./*.ts', '!./index.ts', '!./types.ts', '!./registry.ts'], { eager: true, import: 'default' })

const PAGES: CaseStudyPage[] = Object.values(modules)

export function findCasePage(slug: string): CaseStudyPage | null {
  return PAGES.find((page) => page.slug === slug) ?? null
}

export const casePages = (): readonly CaseStudyPage[] => PAGES
