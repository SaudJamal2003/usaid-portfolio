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

/* The cutout portrait on a terracotta chip (--portrait-chip), the same at
   every hour, so it sits right on the light and the dark page alike. */
function PortraitChip() {
  return (
    <span className="block size-12 shrink-0 overflow-hidden rounded-card bg-[var(--portrait-chip)] lg:size-16">
      <img
        src={chip1x}
        srcSet={`${chip1x} 128w, ${chip2x} 256w`}
        sizes="(min-width: 1024px) 64px, 48px"
        alt="Usaid Ahmed"
        width={64}
        height={64}
        fetchPriority="high"
        className="block size-full"
      />
    </span>
  )
}

export function Hero() {
  const index = useWordRotation(NOTES.length)

  return (
    /* The rooftop scene is a band at the top of the page, under the header:
       1600 x 448 in shape on desktops (345px tall at 1280 wide, 390px from
       1440 up, where the column stops growing), 260px on phones. The text
       sits below it on the page's own ground, centred: the greeting with the
       portrait chip, one sentence, the two actions, then the stats. The
       greeting and actions are inside 1280 x 800 without scrolling.

       The band has no bottom edge: it fades into the page (index.css,
       .scene), over a faint static grid that runs behind the band and the
       text (.hero-grid), so the text sits in the same sky. */
    <section id="home" className="relative isolate w-full pb-4">
      <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0 -z-10" />
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6">
        <div className="relative h-[260px] lg:aspect-[1600/448] lg:h-auto lg:min-h-[260px]">
          <Scene className="absolute inset-0 rounded-t-panel" />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[46rem] flex-col items-center px-6 pt-8 text-center lg:pt-12">
        {/* Egg 12: the handwritten note, now beside the chip. Above the row
            on phones, to the left of the chip on desktops. */}
        <div className="relative flex flex-col items-center lg:block">
          <HeroNote
            notes={NOTES}
            index={index}
            className="mb-1 flex flex-col items-center lg:absolute lg:bottom-[38%] lg:right-[calc(100%+8px)] lg:mb-0 lg:block"
          />
          <div className="flex items-center gap-4">
            <PortraitChip />
            <h1 className="font-display text-[clamp(40px,4.6vw,64px)] font-medium leading-[1.05] tracking-[-0.04em] text-ink">
              {hero.greeting}
            </h1>
          </div>
        </div>

        <p className="mt-5 max-w-[40rem] text-[18px] leading-[1.55] text-ink-2 text-balance lg:text-[20px]">
          <Sentence text={hero.sentence} />
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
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
