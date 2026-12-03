import chip1x from '../../assets/figma/portrait-chip-128.webp'
import chip2x from '../../assets/figma/portrait-chip-256.webp'
import { hero } from '../../content/site'
import { ActionLink } from '../shared/ActionLink'
import { HeroNote } from './hero/HeroNote'
import { useWordRotation } from './useWordRotation'
import { Scene } from '../../scene/Scene'
import { ProofStrip } from './ProofStrip'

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

/* The cutout portrait, centred above the headline, overlapping the bottom
   of the scene's fade by half its height. Round 1 is the still frame; the
   hover, tap and click behaviour comes once the art is approved. */
function Portrait() {
  return (
    <span className="hero-portrait relative z-10 -mt-10 block size-20 lg:-mt-12 lg:size-24">
      <img
        src={chip1x}
        srcSet={`${chip1x} 128w, ${chip2x} 256w`}
        sizes="(min-width: 1024px) 96px, 80px"
        alt="Usaid Ahmed"
        width={96}
        height={96}
        fetchPriority="high"
        className="block size-full"
      />
    </span>
  )
}

export function Hero() {
  const index = useWordRotation(NOTES.length)

  return (
    /* The scene is a full-width band at the top of the page, the header
       over its sky: about 300px tall at 1280 wide (23.4vw, 240px to 360px).
       It fades into the page at the bottom, over a faint static grid that
       runs behind the band and the text (.hero-grid). Below it, centred: the
       portrait over the fade, the greeting, one sentence, the two actions,
       then the stats, with a soft grainy glow in the palette's colours
       behind the headline (.hero-glow). */
    <section id="home" className="relative isolate w-full pb-4">
      <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0 -z-10" />
      <div className="relative h-[clamp(240px,23.4vw,360px)] w-full">
        <Scene className="absolute inset-0" />
      </div>

      <div className="relative mx-auto flex w-full max-w-[46rem] flex-col items-center px-6 text-center">
        <div aria-hidden="true" className="hero-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-[120%] lg:inset-x-[-20%]" />
        <Portrait />
        {/* Egg 12: the handwritten note, beside the greeting. */}
        <div className="relative mt-3 flex flex-col items-center lg:block">
          <HeroNote
            notes={NOTES}
            index={index}
            className="mb-1 flex flex-col items-center lg:absolute lg:bottom-[60%] lg:right-[calc(100%+12px)] lg:mb-0 lg:block"
          />
          <h1 className="font-display text-[clamp(40px,4.6vw,64px)] font-medium leading-[1.05] tracking-[-0.04em] text-ink">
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

      <ProofStrip />
    </section>
  )
}
