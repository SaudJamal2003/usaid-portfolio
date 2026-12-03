import caseStudies from './caseStudies.json'
import content from './content.json'
import { looksLikeContent, type CmsCaseStudy, type CmsContent } from '../types'

/**
 * The site's content. Edit content.json and caseStudies.json directly; images
 * they point to live in public/content/media (run `npm run images:optimize`
 * after adding one, for its AVIF and WebP copies).
 */

export const SNAPSHOT_CONTENT: CmsContent | null = looksLikeContent(content) ? content : null

const SNAPSHOT_CASE_STUDIES = caseStudies as unknown as Record<string, CmsCaseStudy>

export function findSnapshotCaseStudy(slug: string): CmsCaseStudy | null {
  return Object.hasOwn(SNAPSHOT_CASE_STUDIES, slug) ? SNAPSHOT_CASE_STUDIES[slug] : null
}
