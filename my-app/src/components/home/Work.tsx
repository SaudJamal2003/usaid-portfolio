import { lazy, Suspense, type ComponentProps } from 'react'
import { work } from '../../content/site'
import { WorkMasonry } from '../shared/WorkMasonry'

/* The home page's case studies, in every mode: the two-column masonry of
   framed cards (shared/WorkMasonry.tsx) under a quiet "Selected work"
   strip, or, with work.layout set to "carousel" in content/site.ts, the
   WebGL carousel under its big heading, loaded only then. Sketch passes
   its ink look through to the masonry. */

const WorkCarousel = lazy(() => import('./work/WorkCarousel').then((m) => ({ default: m.WorkCarousel })))

export function Work(props: ComponentProps<typeof WorkMasonry>) {
  if (work.layout === 'carousel')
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
        <Suspense fallback={null}>
          <WorkCarousel />
        </Suspense>
      </section>
    )
  return (
    <section id="work" aria-labelledby="work-title" className="mx-auto mt-section w-full max-w-page px-6 lg:px-8">
      {/* One quiet line between two rules. */}
      <div className="border-y border-hairline py-3">
        <h2 id="work-title" className="text-[13px] font-medium leading-5 tracking-normal text-ink">
          Selected work
        </h2>
      </div>
      <WorkMasonry {...props} />
    </section>
  )
}
