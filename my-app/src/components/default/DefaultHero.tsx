import photo192 from '../../assets/portrait/portrait-192.webp'
import photo384 from '../../assets/portrait/portrait-384.webp'
import { defaultHero, hero } from '../../content/site'
import { ActionLink } from '../shared/ActionLink'
import { PixelBand } from './pixel/PixelBand'

/* The default home's hero. The pixel scenery runs across the very top of
   the page and fades into it; the black-and-white portrait (a transparent
   cutout) stands over the fade, centred; under it the greeting, the
   headline with its last word in the accent, the one-sentence intro and
   two buttons. All of it fits the first screen at 1280 x 800, above the
   dock, and the section fills that screen. Same copy as sketch mode (content/site.ts). */

/** "**bold**" phrases in the intro, set in semibold ink. */
function withBold(text: string) {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 ? (
      <strong key={i} className="font-semibold text-ink">
        {part}
      </strong>
    ) : (
      part
    ),
  )
}

export function DefaultHero() {
  return (
    // The first screen is the hero alone; what follows starts below it.
    <section className="relative min-h-svh">
      <PixelBand />
      <div className="relative mx-auto -mt-[96px] lg:-mt-[112px] flex max-w-page flex-col items-center px-6 text-center lg:px-8">
        <img
          src={photo384}
          srcSet={`${photo192} 192w, ${photo384} 384w`}
          sizes="(min-width: 1024px) 160px, 128px"
          width={384}
          height={384}
          alt="Usaid Ahmed"
          fetchPriority="high"
          decoding="async"
          className="portrait-fade aspect-square w-[clamp(128px,11.5vw,160px)] object-contain"
        />
        <p className="mt-2 text-[18px] font-semibold leading-7 text-ink sm:text-[20px]">{defaultHero.hello}</p>
        <h1 className="mt-1 max-w-[11.5em] text-balance font-display text-[clamp(40px,4.4vw,60px)] font-normal leading-[1.05] tracking-[-0.05em] text-ink">
          {defaultHero.headline} <span className="text-accent-display">{defaultHero.accentWord}</span>
        </h1>
        <p className="mt-4 max-w-[52ch] text-[17px] leading-7 text-ink-2 sm:text-[18px]">{withBold(hero.sentence)}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ActionLink href="#work">See my work</ActionLink>
          <ActionLink href="#contact" variant="secondary">
            Get in touch
          </ActionLink>
        </div>
      </div>
    </section>
  )
}
