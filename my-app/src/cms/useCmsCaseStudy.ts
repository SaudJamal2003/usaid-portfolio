import { useEffect, useState } from 'react'
import type { CmsCaseStudy } from '../content/types'
import { CMS_URL } from './config'

/**
 * Fetches one CMS-authored case study.
 *
 * One request for the whole page: the API hydrates every block's media into the
 * same payload, so there is no per-block or per-image fetch. With the
 * integration off this never makes a request and reports `missing` from the
 * first render, leaving the caller to fall back to the bundled snapshot.
 */

const TIMEOUT_MS = 4000

export type CaseStudyLoad =
  | { state: 'loading' }
  | { state: 'ready'; caseStudy: CmsCaseStudy; preview: boolean }
  | { state: 'missing' }

function looksLikeCaseStudy(value: unknown): value is CmsCaseStudy {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Record<string, unknown>
  return typeof candidate.title === 'string' && Array.isArray(candidate.blocks)
}

export function useCmsCaseStudy(slug: string, previewToken?: string): CaseStudyLoad {
  /* Seeded rather than set from inside the effect: with no CMS configured there
     is nothing to fetch, and saying so via setState costs a render pass. */
  const [load, setLoad] = useState<CaseStudyLoad>(() =>
    CMS_URL ? { state: 'loading' } : { state: 'missing' },
  )

  useEffect(() => {
    if (!CMS_URL) return

    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS)

    // A preview token is the only way to reach an unpublished study, and it is
    // minted by the CMS for an authenticated editor.
    const url = previewToken
      ? `${CMS_URL}/api/v1/preview/${encodeURIComponent(previewToken)}`
      : `${CMS_URL}/api/v1/case-studies/${encodeURIComponent(slug)}`

    fetch(url, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        const record = previewToken ? data?.caseStudy : data
        setLoad(
          looksLikeCaseStudy(record)
            ? { state: 'ready', caseStudy: record, preview: Boolean(previewToken) }
            : { state: 'missing' },
        )
      })
      .catch(() => setLoad({ state: 'missing' }))
      .finally(() => window.clearTimeout(timer))

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [slug, previewToken])

  return load
}
