import { createContext, useContext } from 'react'
import { SNAPSHOT_CONTENT } from './snapshot'
import type { CmsContent } from './types'

/**
 * Where every component gets its content from.
 *
 * By default that is the snapshot bundled in ./snapshot. A provider higher in
 * the tree may supply something fresher -- the CMS integration in src/cms does
 * exactly that when it is switched on -- and components neither know nor care
 * which one they are reading.
 *
 * The context and its hook live apart from any provider component: a module
 * that exports both a component and other values breaks Fast Refresh.
 */

export type ContentState = {
  /** Content from a live source, or null when there is none (or not yet). */
  content: CmsContent | null
  /** false until a live source settles either way; useful when debugging, not for gating render. */
  settled: boolean
}

export const ContentContext = createContext<ContentState>({ content: null, settled: false })

/** Live content when a provider has some, otherwise the bundled snapshot.
 *  Still typed as nullable: each consumer keeps its own last-resort constant,
 *  so a missing or partial payload can never blank a section. */
export function useContent(): CmsContent | null {
  return useContext(ContentContext).content ?? SNAPSHOT_CONTENT
}
