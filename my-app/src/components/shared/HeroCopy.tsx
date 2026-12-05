import type { ReactNode } from 'react'
import { hero } from '../../content/site'
import { ActionLink } from './ActionLink'

/* The hero's copy, the same in every mode and placed the same, so switching
   modes never moves it: under each mode's band (the same height in all,
   clamp(260px, 30vw, 480px)), the portrait overlapping the band by half its
   size, then the greeting as the headline, large and on one line, the
   sentence, and the two actions. At 1280 x 800 the actions sit inside the fold
   by 16px or more.

   Only the look differs, through tokens: the headline's face (.font-serif:
   Inter Tight in light and dark, the serif in sketch). Each mode
   brings its own portrait (pixels or ink dots on hover), and sketch its
   handwritten note, which is absolutely placed so it never moves the rest. */

/** The portrait's size and overlap with the band, for every mode's portrait. */
export const HERO_PORTRAIT = 'relative z-10 -mt-[72px] size-36 lg:-mt-24 lg:size-48'

/** "**bold**" phrases in the sentence, set in semibold ink. */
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

export function HeroCopy({ portrait, note }: { portrait: ReactNode; note?: ReactNode }) {
  return (
    <div className="relative mx-auto flex w-full max-w-page flex-col items-center px-6 text-center lg:px-8">
      {portrait}
      <div className="relative mt-3 self-stretch">
        {note}
        <h1 className="whitespace-nowrap font-serif text-[clamp(48px,5.6vw,80px)] font-normal leading-none text-ink">{hero.greeting}</h1>
      </div>
      <p className="mt-4 max-w-[52ch] text-[17px] leading-7 text-ink-2 sm:text-[18px]">{withBold(hero.sentence)}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <ActionLink href="#work">See my work</ActionLink>
        <ActionLink href="#contact" variant="secondary">
          Get in touch
        </ActionLink>
      </div>
    </div>
  )
}
