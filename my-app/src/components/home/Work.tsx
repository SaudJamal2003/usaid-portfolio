import { lazy, Suspense, type ComponentProps } from 'react'
import { work } from '../../content/site'
import { CaseGrid } from '../shared/CaseGrid'

/* The home page's case studies, in every mode: the static grid of cards
   (shared/CaseGrid.tsx), or, with work.layout set to "carousel" in
   content/site.ts, the WebGL carousel, loaded only then. Sketch passes
   its ink frame and serif through to the grid. */

const WorkCarousel = lazy(() => import('./work/WorkCarousel').then((m) => ({ default: m.WorkCarousel })))

export function Work(props: ComponentProps<typeof CaseGrid>) {
  return (
    /* Full-bleed: Home renders this section outside its 1440px column, so the
       carousel runs to the edges of the window. */
    <section id="work" className="mt-section overflow-x-clip">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <hr className="ink-rule border-t" />
      </div>
      <h2 className="mt-14 px-4 text-center font-serif text-[clamp(44px,5.56vw,80px)] leading-[1.05] text-ink sm:px-6">
        My latest work
      </h2>
      {work.layout === 'carousel' ? (
        <Suspense fallback={null}>
          <WorkCarousel />
        </Suspense>
      ) : (
        <CaseGrid {...props} />
      )}
    </section>
  )
}
