import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { ArrowUp, Check, Copy, Download } from 'lucide-react'
import { person, resume, socials } from '../../content/site'
import { handleLinkClick } from '../../router'
import { SocialIcon } from '../shared/SocialIcon'
import { FooterWindow } from './FooterWindow'

/* The footer on every page, in every mode (sketch draws its window in
   ink; sketch.css). It is the #contact target.

     1. A contact strip of soft cells (stacked on phones): the email as a
        button that copies it, the socials that exist in site.ts, and the
        resume, to download or to view.
     2. A window onto the hero's seafront, with Karachi's time
        (FooterWindow).
     3. A bottom row: the links, when the site was last built, the year,
        and back to the top.

   Soft filled surfaces, no outlines. The orange accent is used once: the
   dot by "Open to full-time roles". Back to top is marked for the smooth
   scroll (lib/smoothScroll.ts), which then moves focus to the top. */

const BUILT = new Date(__BUILD_DATE__)
const BUILT_LABEL = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(BUILT)
const YEAR = BUILT.getFullYear()

const go = (href: string) => (e: MouseEvent<HTMLElement>) => handleLinkClick(e, href)

const CELL = 'flex flex-col gap-4 rounded-[24px] bg-raised p-5 sm:p-6'
const LABEL = 'flex items-center gap-2 text-[16px] leading-6 text-ink-2'
const LINK = "relative after:absolute after:inset-x-0 after:-inset-y-2.5 after:content-[''] rounded-[4px] text-[16px] font-medium leading-6 text-ink underline-offset-4 hover:underline"

/** A soft filled circle; hover darkens it a little. */
const SOCIAL = 'grid size-12 place-items-center rounded-full bg-raised-strong text-ink transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--raised-strong),black_8%)] motion-reduce:transition-none'

function ResumeCell({ href, fileName, size }: NonNullable<typeof resume>) {
  return (
    <div className={CELL}>
      <p className={LABEL}>Resume, PDF, {size}</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <a
          href={href}
          download={fileName}
          className="inline-flex min-h-12 items-center gap-2 rounded-[16px] bg-ink px-4 text-[16px] font-semibold text-bg shadow-[var(--shadow-soft)] transition-opacity duration-150 hover:opacity-85 motion-reduce:transition-none"
        >
          <Download aria-hidden="true" className="size-5 shrink-0" strokeWidth={2} />
          Download resume
        </a>
        <a href={href} target="_blank" rel="noopener" className={LINK}>
          View
          <span className="sr-only"> resume (opens in a new tab)</span>
        </a>
      </div>
    </div>
  )
}

function CopyEmail() {
  const [copied, setCopied] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(person.email)
    } catch {
      // No clipboard (an insecure page, an old browser): open the mail app.
      window.location.href = `mailto:${person.email}`
      return
    }
    setCopied(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className={CELL}>
      <p className={LABEL}>
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-accent" />
        {/* Both texts share one cell, so the label keeps its height when it
            switches (on a phone the long one wraps). */}
        <span className="grid">
          <span className={`col-start-1 row-start-1 ${copied ? 'invisible' : ''}`}>Open to full-time roles and collaborations</span>
          <span aria-live="polite" className={`col-start-1 row-start-1 ${copied ? '' : 'invisible'}`}>
            {copied ? 'Copied' : ''}
          </span>
        </span>
      </p>
      <button
        type="button"
        onClick={() => void copy()}
        className="group inline-flex min-h-12 max-w-full items-center justify-between gap-3 self-start rounded-[16px] bg-surface px-4 py-2 text-left shadow-[var(--shadow-soft)] transition-colors hover:bg-raised-strong motion-reduce:transition-none"
      >
        <span className="[overflow-wrap:anywhere] font-display text-[clamp(18px,2vw,22px)] font-medium leading-7 tracking-[-0.02em] text-ink">
          {/* A narrow screen breaks the address before the @, not inside it. */}
          {person.email.split('@')[0]}
          <wbr />@{person.email.split('@')[1]}
        </span>
        <span className="sr-only">, copy</span>
        {copied ? (
          <Check aria-hidden="true" className="size-5 shrink-0 text-positive" strokeWidth={2.25} />
        ) : (
          <Copy aria-hidden="true" className="size-5 shrink-0 text-ink-2" strokeWidth={2} />
        )}
      </button>
    </div>
  )
}

export function DefaultFooter() {

  return (
    <footer id="contact" className="mt-section px-4 pb-[calc(24px+env(safe-area-inset-bottom))] font-display sm:px-6">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-4">
        <h2 className="sr-only">Contact</h2>

        {/* Three cells from 1024px; between, the email takes its own row. */}
        <div
          className={`grid gap-4 ${resume ? 'md:grid-cols-2 md:[&>:first-child]:col-span-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)] lg:[&>:first-child]:col-span-1' : 'md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]'}`}
        >
          <CopyEmail />
          {socials.length > 0 && (
            <div className={CELL}>
              <p className={LABEL}>Connect on socials</p>
              <ul className="flex flex-wrap gap-3">
                {socials.map((s) => (
                  <li key={s.id}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} className={SOCIAL}>
                      <SocialIcon id={s.id} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {resume && <ResumeCell {...resume} />}
        </div>

        <FooterWindow />

        <div className="flex flex-col gap-4 px-1 pt-2 sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              <li>
                <a href="/work" onClick={go('/work')} className={LINK}>
                  Work
                </a>
              </li>
              <li>
                <a href="/about" onClick={go('/about')} className={LINK}>
                  About
                </a>
              </li>
              {socials.map((s) => (
                <li key={s.id}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className={LINK}>
                    {s.name}
                  </a>
                </li>
              ))}
              {resume && (
                <li>
                  <a href={resume.href} target="_blank" rel="noopener" className={LINK}>
                    Resume
                  </a>
                </li>
              )}
              <li>
                <a href="#main" data-back-to-top="" className={`${LINK} inline-flex items-center gap-1`}>
                  Back to top
                  <ArrowUp aria-hidden="true" className="size-4" strokeWidth={2} />
                </a>
              </li>
            </ul>
          </nav>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-[14px] leading-5 text-ink-2">
            <span>Last updated {BUILT_LABEL}</span>
            <span>
              © {YEAR} {person.name}
            </span>
          </p>
        </div>
      </div>
    </footer>
  )
}
