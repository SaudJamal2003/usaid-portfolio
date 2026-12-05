import type { MouseEvent } from 'react'
import { closingLine, contact, filled, person } from '../../content/site'
import { handleLinkClick } from '../../router'
import { useMode } from '../../mode/context'
import { sketchTried } from '../../mode/mode'
import { useClientState } from '../../lib/hydration'

/* The default site's footer: a plain contact block. It is the #contact
   target on every page. Resume and LinkedIn show once their links are real
   (TODO(usaid) in site.ts). Sketch mode keeps the chai table instead
   (components/layout/SiteFooter.tsx).

   It closes with a quiet line, the one the hero used to carry.

   Until sketch mode has been tried, a handwritten line here is the second
   way in (the first is the note by the pencil in the header). */

const BUILT_LABEL = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(
  new Date(__BUILD_DATE__),
)

const LINK = 'rounded-[4px] text-[16px] font-medium text-ink underline-offset-4 hover:underline'

const go = (href: string) => (e: MouseEvent<HTMLElement>) => handleLinkClick(e, href)

export function DefaultFooter() {
  const { setMode } = useMode()
  const [untried] = useClientState(false, () => !sketchTried())
  const resume = filled(contact.resumeUrl)
  const linkedin = filled(contact.linkedin)

  return (
    // Room under the panel for the floating dock (DefaultNav), so it never
    // covers the footer's last line.
    <footer id="contact" className="mt-section px-4 pb-[calc(112px+env(safe-area-inset-bottom))] sm:px-6">
      <div className="mx-auto w-full max-w-page rounded-[32px] bg-raised px-6 py-12 sm:px-12 sm:py-16">
        <h2 className="font-display text-[clamp(40px,4.6vw,64px)] font-medium leading-[1.04] tracking-[-0.05em] text-ink">Let’s talk</h2>
        <a
          href={`mailto:${person.email}`}
          className="mt-6 inline-block break-all rounded-[4px] text-[clamp(20px,2.4vw,28px)] font-semibold text-accent-text underline decoration-2 underline-offset-[6px]"
        >
          {person.email}
        </a>

        <nav aria-label="Footer" className="mt-12">
          <ul className="flex flex-wrap gap-x-8 gap-y-3">
            <li>
              <a href="/about" onClick={go('/about')} className={LINK}>
                About
              </a>
            </li>
            <li>
              <a href="/work" onClick={go('/work')} className={LINK}>
                All work
              </a>
            </li>
            {resume && (
              <li>
                <a href={resume} target="_blank" rel="noreferrer" className={LINK}>
                  Resume
                </a>
              </li>
            )}
            {linkedin && (
              <li>
                <a href={linkedin} target="_blank" rel="noreferrer" className={LINK}>
                  LinkedIn
                </a>
              </li>
            )}
          </ul>
        </nav>

        {untried && (
          <p className="mt-10 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-hand text-[24px] leading-none text-ink">psst, this site has a sketch mode</span>
            <button
              type="button"
              onClick={() => void setMode('sketch')}
              className="rounded-[4px] text-[16px] font-medium text-accent-text underline underline-offset-4"
            >
              Open the sketch
            </button>
          </p>
        )}

        <p className="mt-10 text-[16px] leading-6 text-ink-2">
          {closingLine.text} <span className="text-accent-text">{closingLine.accent}</span>.
        </p>
        <p className="mt-2 text-[14px] leading-5 text-ink-3">
          {person.name}, {person.city}. Last updated {BUILT_LABEL}.
        </p>
      </div>
    </footer>
  )
}
