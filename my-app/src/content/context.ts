import { SNAPSHOT_CONTENT } from './snapshot'
import type { CmsContent } from './types'

/**
 * Where every component gets its content from: the JSON bundled in
 * ./snapshot, which is the site's only source of content.
 *
 * Still typed as nullable: each consumer keeps its own last-resort constant,
 * so a malformed file can never blank a section.
 */
export function useContent(): CmsContent | null {
  return SNAPSHOT_CONTENT
}
