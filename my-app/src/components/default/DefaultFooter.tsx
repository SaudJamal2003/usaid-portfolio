import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { ArrowUp, Check, Copy } from 'lucide-react'
import { contact, filled, person } from '../../content/site'
import { handleLinkClick } from '../../router'
import { FooterWindow } from './FooterWindow'

/* The footer on every page, in every mode (sketch draws its window in
   ink; sketch.css). It is the #contact target.

     1. A contact strip, two soft cells (stacked on phones): the email as a
        button that copies it, and the socials that exist in site.ts.
     2. A window onto the hero's seafront, with Karachi's time
        (FooterWindow).
     3. A bottom row: the links, when the site was last built, the year,
        and back to the top.

   Soft filled surfaces, no outlines. The orange accent is used once: the
   dot by "Open to full-time roles". Resume shows once its link is real
   (TODO(usaid) in site.ts). */

const BUILT = new Date(__BUILD_DATE__)
const BUILT_LABEL = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(BUILT)
const YEAR = BUILT.getFullYear()

const go = (href: string) => (e: MouseEvent<HTMLElement>) => handleLinkClick(e, href)

const CELL = 'flex flex-col gap-4 rounded-[24px] bg-raised p-5 sm:p-6'
const LABEL = 'flex items-center gap-2 text-[16px] leading-6 text-ink-2'
const LINK = "relative after:absolute after:inset-x-0 after:-inset-y-2.5 after:content-[''] rounded-[4px] text-[16px] font-medium leading-6 text-ink underline-offset-4 hover:underline"

/** LinkedIn's "in" mark. */
function LinkedInMark() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.83v1.5h.05c.53-1 1.84-1.8 3.4-1.8 3.63 0 4.22 2.2 4.22 5.06v6.24h-4v-5.53c0-1.32-.02-3.02-1.84-3.02-1.85 0-2.13 1.44-2.13 2.92v5.63h-4v-11Z" />
    </svg>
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
  const resume = filled(contact.resumeUrl)
  const linkedin = filled(contact.linkedin)
  const socials = [...(linkedin ? [{ name: 'LinkedIn', href: linkedin, icon: <LinkedInMark /> }] : [])]

  return (
    <footer id="contact" className="mt-section px-4 pb-[calc(24px+env(safe-area-inset-bottom))] font-display sm:px-6">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-4">
        <h2 className="sr-only">Contact</h2>

        <div className="grid gap-4 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <CopyEmail />
          {socials.length > 0 && (
            <div className={CELL}>
              <p className={LABEL}>Connect on socials</p>
              <ul className="flex flex-wrap gap-3">
                {socials.map((s) => (
                  <li key={s.name}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={s.name}
                      className="grid size-12 place-items-center rounded-full bg-ink text-bg shadow-[var(--shadow-soft)] transition-opacity hover:opacity-85 motion-reduce:transition-none"
                    >
                      {s.icon}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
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
              {linkedin && (
                <li>
                  <a href={linkedin} target="_blank" rel="noreferrer" className={LINK}>
                    LinkedIn
                  </a>
                </li>
              )}
              {resume && (
                <li>
                  <a href={resume} target="_blank" rel="noreferrer" className={LINK}>
                    Resume
                  </a>
                </li>
              )}
              <li>
                <a href="#main" className={`${LINK} inline-flex items-center gap-1`}>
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
