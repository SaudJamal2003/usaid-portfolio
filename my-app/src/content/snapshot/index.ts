import caseStudies from './caseStudies.json'
import content from './content.json'
import { looksLikeContent, type CmsCaseStudy, type CmsContent } from '../types'

/**
 * The published content, frozen into the bundle by `npm run content:snapshot`.
 *
 * Both JSON files and the images under public/content/media are generated --
 * change the content at its source and re-run the script rather than editing
 * them by hand.
 */

export const SNAPSHOT_CONTENT: CmsContent | null = looksLikeContent(content) ? content : null

const SNAPSHOT_CASE_STUDIES = caseStudies as unknown as Record<string, CmsCaseStudy>

export function findSnapshotCaseStudy(slug: string): CmsCaseStudy | null {
  return Object.hasOwn(SNAPSHOT_CASE_STUDIES, slug) ? SNAPSHOT_CASE_STUDIES[slug] : null
}
