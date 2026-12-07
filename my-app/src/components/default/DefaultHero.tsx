import { HERO_PORTRAIT, HeroCopy } from '../shared/HeroCopy'
import { PixelBand } from './pixel/PixelBand'
import { PixelPortrait } from './pixel/PixelPortrait'

/* The default home's hero (light and dark): the pixel scenery across the
   very top of the page, fading into it, then the hero's copy, the same as
   sketch mode's and in the same places (shared/HeroCopy.tsx), with the
   portrait that turns into pixels under the cursor. The section is as
   tall as its content: no viewport-height floor (it held the stats below
   the fold; with them off it only left an empty band), so Selected work
   starts the standard section spacing (128px) below the buttons. */

export function DefaultHero() {
  return (
    <section className="relative">
      <PixelBand />
      <HeroCopy portrait={<PixelPortrait className={HERO_PORTRAIT} />} />
    </section>
  )
}
