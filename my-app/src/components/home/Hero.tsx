import { hero } from '../../content/site'
import { ActionLink } from '../shared/ActionLink'
import { HeroNote } from './hero/HeroNote'
import { useWordRotation } from './useWordRotation'
import { EngravingScene } from '../../scene/engraving/EngravingScene'
import { ProofStrip } from './ProofStrip'
import { ParticlePortrait } from './portrait/ParticlePortrait'

const NOTES = hero.words.map((w) => w.note)

/* "**bold**" phrases in the sentence, as <strong>. */
function Sentence({ text }: { text: string }) {
  return (
    <>
      {text.split('**').map((part, i) =>
        i % 2 ? (
          <strong key={i} className="font-semibold text-ink">
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  )
}

export function Hero() {
  const index = useWordRotation(NOTES.length)

  return (
    /* The scene is a full-width band at the top of the page, the header
       over its sky: the engraving is 3:1, so the band is a third of the
       width, cropped a little at the top (260px to 480px; 384px at 1280
       wide). It fades into the page at the bottom, over a faint
       graph-paper grid that runs behind the band and the text (.hero-grid). Below it, centred: the portrait over the
       fade, the greeting in a serif, one sentence, the two actions, then
       the stats on tracing paper. */
    <section id="home" className="relative isolate w-full pb-4">
      <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0 -z-10" />
      {/* The first screen: at least the viewport tall, so the stats start
          below the fold and the dock (fixed at the bottom) floats over empty
          paper, never over a card. */}
      <div className="min-h-svh">
        <div className="relative h-[clamp(260px,30vw,480px)] w-full">
          <EngravingScene className="absolute inset-0" />
        </div>

        <div className="relative mx-auto flex w-full max-w-[46rem] flex-col items-center px-6 text-center">
          {/* Centred over the fade, overlapping the band by half its height. */}
          <ParticlePortrait className="relative z-10 -mt-[72px] size-36 lg:-mt-24 lg:size-48" />
          {/* Egg 12: the handwritten note, beside the greeting. */}
          <div className="relative mt-3 flex flex-col items-center lg:block">
            <HeroNote
              notes={NOTES}
              index={index}
              className="mb-1 flex flex-col items-center lg:absolute lg:bottom-[60%] lg:right-[calc(100%+12px)] lg:mb-0 lg:block"
            />
            <h1 className="font-serif text-[clamp(48px,5.6vw,80px)] font-normal leading-[1] tracking-[-0.01em] text-ink">
              {hero.greeting}
            </h1>
          </div>

          <p className="mt-4 max-w-[40rem] text-[18px] leading-[1.55] text-ink-2 text-balance lg:text-[20px]">
            <Sentence text={hero.sentence} />
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <ActionLink href="#work">See my work</ActionLink>
            <ActionLink href="#contact" variant="secondary">
              Get in touch
            </ActionLink>
          </div>
        </div>
      </div>

      <ProofStrip />
    </section>
  )
}
