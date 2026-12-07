import { lazy, Suspense } from 'react'
import { work } from '../../content/site'
import { SectionHeading } from '../shared/SectionHeading'
import { WorkFilter } from '../shared/WorkFilter'
import { WorkMasonry, type MasonryProps } from '../shared/WorkMasonry'

/* The case studies, on the home page and on /work (pages/WorkIndex.tsx),
   in every mode: the two-column masonry of
   framed cards (shared/WorkMasonry.tsx) under its "Selected work" heading
   (the same as Experience's), or, with work.layout set to "carousel" in content/site.ts, the
   WebGL carousel under its big heading, loaded only then. Sketch passes
   its ink look through to the masonry. */

const WorkCarousel = lazy(() => import('./work/WorkCarousel').then((m) => ({ default: m.WorkCarousel })))

type WorkProps = Pick<MasonryProps, 'look' | 'firstScreen'> & {
  headingAs?: 'h1' | 'h2'
  heading?: string
  /** /work's type filters. */
  filter?: boolean
}

export function Work({ headingAs, heading = 'Selected work', filter, ...props }: WorkProps) {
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
      {/* The same heading as Experience (shared/SectionHeading). */}
      <SectionHeading id="work-title" as={headingAs}>{heading}</SectionHeading>
      {filter ? <WorkFilter {...props} /> : <WorkMasonry {...props} />}
    </section>
  )
}
