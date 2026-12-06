import { findCasePage } from '../../content/caseStudies/registry'
import { CasePage } from './CasePage'

/* The case study route's chunk: the template and every typed page's data
   (lazyRoute.ts loads it). */
export function CaseRoute({ slug }: { slug: string }) {
  const page = findCasePage(slug)
  return page ? <CasePage page={page} /> : null
}
