import type { CaseStudyPage } from './types'

/* Every typed case study page, by slug: in the case study chunk (and the
   build-time render), never the main bundle. index.ts has the doc. */

const modules = __INCLUDE_DRAFTS__
  ? import.meta.glob<CaseStudyPage>(['./*.ts', '!./index.ts', '!./types.ts', '!./registry.ts'], { eager: true, import: 'default' })
  : __INCLUDE_UNPUBLISHED__
    ? import.meta.glob<CaseStudyPage>(['./*.ts', '!./index.ts', '!./types.ts', '!./registry.ts', '!./shukar-hai.ts'], { eager: true, import: 'default' })
    : import.meta.glob<CaseStudyPage>(['./*.ts', '!./index.ts', '!./types.ts', '!./registry.ts', '!./dayframe.ts', '!./oro-patient.ts', '!./shukar-hai.ts'], { eager: true, import: 'default' })

const PAGES: CaseStudyPage[] = Object.values(modules)

export function findCasePage(slug: string): CaseStudyPage | null {
  return PAGES.find((page) => page.slug === slug) ?? null
}

export const casePages = (): readonly CaseStudyPage[] => PAGES
