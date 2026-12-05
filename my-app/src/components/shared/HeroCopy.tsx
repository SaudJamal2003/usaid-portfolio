import type { ReactNode } from 'react'
import { hero } from '../../content/site'
import { ActionLink } from './ActionLink'

/* The hero's copy, the same in every mode and placed the same, so switching
   modes never moves it: under each mode's band (the same height in all,
   clamp(260px, 30vw, 480px)), the portrait overlapping the band by half its
   size, then the small greeting, the headline (one line on wide screens,
   wrapping on phones) with its last word in the accent, the sentence, and
   the two actions. The gaps between them are tight enough that at
   1280 x 800 the actions clear the dock by 16px or more.

   Only the look differs, through tokens: the headline's face (.font-serif:
   Inter Tight in light and dark, the serif in sketch) and the accent
   (--accent-display, 3:1 or more as large text in every mode). Each mode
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
      <div className="relative mt-2 self-stretch">
        {note}
        <p className="text-[18px] font-semibold leading-7 text-ink sm:text-[20px]">{hero.hello}</p>
      </div>
      <h1 className="text-balance font-serif text-[clamp(40px,4.4vw,60px)] font-normal leading-[1.05] text-ink lg:whitespace-nowrap">
        {hero.headline} <span className="text-accent-display">{hero.accentWord}</span>
      </h1>
      <p className="mt-3 max-w-[52ch] text-[17px] leading-7 text-ink-2 sm:text-[18px]">{withBold(hero.sentence)}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <ActionLink href="#work">See my work</ActionLink>
        <ActionLink href="#contact" variant="secondary">
          Get in touch
        </ActionLink>
      </div>
    </div>
  )
}
