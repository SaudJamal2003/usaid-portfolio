import { findSnapshotCaseStudy } from './snapshot'

/* Each page's tab title and meta description, for the pre-rendered HTML
   (scripts/prerender.mjs, which adds the canonical and social tags) and for
   in-app navigation (App.tsx). The home page's two are index.html's. */

export type PageHead = { title: string; description: string; noindex: boolean }

const page = (title: string, description: string, noindex = false): PageHead => ({ title, description, noindex })
const caseStudy = (slug: string) => {
  const study = findSnapshotCaseStudy(slug)
  return page(`${study?.title ?? 'Case study'} - Usaid Ahmed`, study?.shortDescription ?? '')
}

const HEADS: Record<string, () => PageHead> = {
  '/': () => page('Usaid Ahmed - Product Designer', 'Design is my favorite thing to Overthink.'),
  '/about': () => page('About - Usaid Ahmed', 'About Usaid Ahmed, product designer at ByteCorp in Karachi.'),
  '/work': () => page('Work - Usaid Ahmed', "Things I've designed and built. Usaid Ahmed, product designer at ByteCorp in Karachi."),
  '/work/shukar-hai': () => page('Shukar Hai - Usaid Ahmed', 'A thoughtful donation experience that turns a simple contribution into something more personal and purposeful.'),
  '/work/cric-pr': () => caseStudy('cric-pr'),
  '/404': () => page('Page not found - Usaid Ahmed', 'This page is not available.', true),
}

/** Every pre-rendered page but the typed case studies (and 404). */
export const PAGE_PATHS = Object.keys(HEADS).filter((path) => path !== '/404')

export const headOf = (path: string): PageHead => (HEADS[path] ?? HEADS['/404'])()
