import { useEffect } from 'react'
import { applyHead } from '../components/casePage/head'
import { Work } from '../components/home/Work'
import type { MasonryLook } from '../components/shared/masonryLook'
import { workPage } from '../content/site'
import { PageFooter, PageHeader } from '../mode/chrome'

/* /work: the home page's "Selected work" section as a page of its own. It
   renders that same component, so the projects, their order, the cards and
   the scroll bend cannot differ (scripts/check-work.mjs checks the built
   pages). Here it has its own heading, as the page's h1, and filters by
   type (shared/WorkFilter.tsx). Sketch passes its ink look
   (sketch/SketchShell.tsx). */

export function WorkIndex({ look }: { look?: MasonryLook }) {
  useEffect(() => applyHead({ ...workPage, noindex: false }), [])
  return (
    <>
      <div className="bg-bg font-sans text-ink antialiased">
        <PageHeader />
        <main id="main" tabIndex={-1} className="outline-none">
          <Work look={look} headingAs="h1" heading={workPage.heading} firstScreen={2} filter />
        </main>
      </div>
      <PageFooter />
    </>
  )
}
