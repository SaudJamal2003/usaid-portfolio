import { hero } from '../content/site'
import { ActionLink } from '../components/shared/ActionLink'
import { DefaultStats } from '../components/default/DefaultStats'
import { Experience } from '../components/shared/Experience'
import { Testimonials } from '../components/home/Testimonials'
import { Work } from '../components/home/Work'
import { PageFooter, PageHeader } from '../mode/chrome'

/* The default site's home page (light and dark). Sketch mode has its own
   (pages/Home.tsx, in the sketch chunk). Nothing here may import sketch
   code: the engraving, the WebGL portrait, the eggs, the dock.

   The hero is a stand-in until the pixel band and the portrait land; the
   copy is the site's own (content/site.ts). */

const COLUMN = 'mx-auto w-full max-w-[1440px] overflow-x-clip'

/** "**bold**" phrases in the hero sentence, set in medium. */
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

export function DefaultHome() {
  return (
    <>
      <div className="bg-bg font-sans text-ink antialiased">
        <PageHeader />
        <main>
          <section className="mx-auto flex w-full max-w-page flex-col items-center px-6 pb-16 pt-16 text-center lg:px-8">
            <h1 className="font-display text-[clamp(40px,5.4vw,72px)] leading-[1.04] tracking-[-0.045em] text-ink">
              {hero.greeting}
            </h1>
            <p className="mt-6 max-w-[40ch] text-[18px] leading-7 text-ink-2 sm:text-[20px] sm:leading-8">{withBold(hero.sentence)}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ActionLink href="#work">See my work</ActionLink>
              <ActionLink href="#contact" variant="secondary">
                Get in touch
              </ActionLink>
            </div>
          </section>
          <DefaultStats />
          <Work />
          <div className={COLUMN}>
            <Experience />
            <Testimonials />
          </div>
        </main>
      </div>
      <PageFooter />
    </>
  )
}
