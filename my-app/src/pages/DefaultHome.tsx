import { DefaultHero } from '../components/default/DefaultHero'
import { PixelCounters } from '../components/default/PixelCounters'
import { SHOW_STATS } from '../content/site'
import { Experience } from '../components/shared/Experience'
import { Recommendations } from '../components/home/Recommendations'
import { Work } from '../components/home/Work'
import { PageFooter, PageHeader } from '../mode/chrome'

/* The default site's home page (light and dark). Sketch mode has its own
   (pages/Home.tsx, in the sketch chunk). Nothing here may import sketch
   code: the engraving, the WebGL portrait, the eggs.

   The header bar floats over the scene (overScene: no room kept at the
   top), so the hero's scenery starts at the very top edge. */

const COLUMN = 'mx-auto w-full max-w-[1440px] overflow-x-clip'

export function DefaultHome() {
  return (
    <>
      <div className="bg-bg font-sans text-ink antialiased">
        <PageHeader overScene />
        <main id="main" tabIndex={-1} className="outline-none">
          <DefaultHero />
          {SHOW_STATS && <PixelCounters />}
          <Work />
          <div className={COLUMN}>
            <Recommendations />
            <Experience />
          </div>
        </main>
      </div>
      <PageFooter />
    </>
  )
}
