import { hero } from '../../content/site'
import { HERO_PORTRAIT, HeroCopy } from '../shared/HeroCopy'
import { HeroNote } from './hero/HeroNote'
import { useWordRotation } from './useWordRotation'
import { EngravingScene } from '../../scene/engraving/EngravingScene'
import { ParticlePortrait } from './portrait/ParticlePortrait'

const NOTES = hero.words.map((w) => w.note)

export function Hero() {
  const index = useWordRotation(NOTES.length)

  return (
    /* Sketch mode's hero. The engraving is a full-width band at the top of
       the page, the header over its sky: it is 3:1, so the band is a third
       of the width, cropped a little at the top (260px to 480px; 384px at
       1280 wide), and fades into the page over a faint graph-paper grid that
       runs behind the band and the text (.hero-grid). Below it the hero's
       copy, the same as the default site's and in the same places
       (shared/HeroCopy.tsx), with the ink-dot portrait and the handwritten
       note beside it. The numbers follow the hero (pages/Home.tsx). */
    <section id="home" className="relative isolate w-full">
      <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0 -z-10" />
      {/* As tall as its content, like the default hero: Selected work
          starts the standard section spacing below the buttons. */}
      <div>
        <div className="relative h-[clamp(260px,30vw,480px)] w-full">
          <EngravingScene className="absolute inset-0" />
        </div>
        <HeroCopy
          portrait={<ParticlePortrait className={HERO_PORTRAIT} />}
          note={
            // Beside the portrait, to its left; placed absolutely, so it
            // never moves the copy. Smaller on phones, to fit beside it.
            <HeroNote
              notes={NOTES}
              index={index}
              className="absolute bottom-[calc(100%+12px)] right-[calc(50%+78px)] origin-bottom-right scale-[0.8] text-left lg:bottom-[calc(100%+28px)] lg:right-[calc(50%+104px)] max-[374px]:right-[calc(50%+58px)] max-[374px]:scale-[0.6] lg:scale-100"
            />
          }
        />
      </div>
    </section>
  )
}
