import type { CmsProject } from '../../content/types'
import { work } from '../../content/site'
import { PROJECT_META, type ProjectMeta } from '../home/work/projectMeta'

/* Every project on the site, from content.json, in its order: the /work
   page lists them all, so a new case study appears there by adding it to
   the content, with no code change. Presentation extras (tags, the
   one-line outcome, the crop) come from projectMeta.ts when they exist. */

export type WorkProject = {
  slug: string
  name: string
  /** The one-line outcome, or undefined if there is no real line yet. */
  outcome?: string
  cover: string
  /** Case study page, where one has been built. */
  href?: string
  meta: ProjectMeta
}

/** Presentation details per project, plus the NDA flag from site content. */
export function metaFor(slug: string): ProjectMeta {
  return { ...(PROJECT_META[slug] ?? {}), nda: work.ndaSlugs.includes(slug) }
}

export function toWorkProject(project: CmsProject): WorkProject {
  const meta = metaFor(project.slug)
  // An empty `result` in projectMeta hides placeholder copy on purpose.
  const outcome = meta.result !== undefined ? meta.result || undefined : project.shortDescription || undefined
  return {
    slug: project.slug,
    name: project.title,
    outcome,
    cover: project.thumbnail?.url ?? '',
    href: project.caseStudySlug ? `/work/${project.caseStudySlug}` : undefined,
    meta,
  }
}
