import { useEffect, useState, type MouseEvent } from 'react'
import { handleLinkClick, usePathname } from '../../router'
import { SignatureMark } from './SignatureMark'

/* The header, the same in every mode: a floating pill at the top of the
   screen. The signature (home) on the left, Work and About in the middle
   with a dot under the current page, Contact as the primary button on the
   right. Its surface is solid (white, or paper in sketch) so it reads over
   any scene; the look per mode comes from the --chrome-* tokens (index.css).

   Fixed, 12px below the top edge (and the notch). After about 80px of
   scrolling it closes up into a compact pill. The home page's scenery runs
   under it (`overScene`); other pages keep room for it at the top. */

const LINKS = [
  { href: '/work', label: 'Work', current: (path: string) => path === '/work' || path.startsWith('/work/') },
  { href: '/about', label: 'About', current: (path: string) => path === '/about' },
]

/** Scrolled far enough for the compact pill. */
const COMPACT_AFTER = 80

const go = (href: string) => (e: MouseEvent<HTMLElement>) => handleLinkClick(e, href)

function useCompact() {
  const [compact, setCompact] = useState(false)
  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > COMPACT_AFTER)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return compact
}

export function SiteHeader({ overScene = false }: { overScene?: boolean }) {
  const path = usePathname().replace(/(.)\/$/, '$1')
  const compact = useCompact()

  return (
    <>
      {/* Pages without the hero's scenery keep room for the pill. */}
      {!overScene && <div aria-hidden="true" className="h-24" />}
      <header className="pointer-events-none fixed inset-x-0 top-[calc(12px+env(safe-area-inset-top))] z-[var(--z-header)] flex justify-center px-3 sm:px-4">
        <div
          data-compact={compact || undefined}
          className="site-header pointer-events-auto grid w-full max-w-[1040px] grid-cols-[1fr_auto_1fr] items-center rounded-full border border-[var(--chrome-line)] bg-surface py-2.5 pe-2.5 ps-5 shadow-[var(--chrome-shadow)] data-[compact]:max-w-[560px] data-[compact]:py-1.5 data-[compact]:pe-1.5 data-[compact]:ps-4"
        >
          <a href="/" onClick={go('/')} aria-label="Usaid, home" className="flex h-11 w-fit items-center rounded-[8px] text-ink">
            <SignatureMark className="block h-[40px] w-[47px]" />
          </a>

          <nav aria-label="Main">
            <ul className="flex items-center gap-1">
              {LINKS.map((link) => {
                const current = link.current(path)
                return (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={go(link.href)}
                      aria-current={current ? 'page' : undefined}
                      className="relative flex h-11 items-center rounded-full px-4 text-[16px] font-semibold text-ink-2 transition-colors duration-[var(--duration-hover)] hover:text-ink aria-[current=page]:text-ink"
                    >
                      {link.label}
                      {current && <span aria-hidden="true" className="absolute bottom-0.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-[var(--chrome-mark)]" />}
                    </a>
                  </li>
                )
              })}
            </ul>
          </nav>

          <a
            href="#contact"
            onClick={go('#contact')}
            className="inline-flex h-11 items-center justify-self-end rounded-[12px] border-[length:var(--chrome-cta-border)] border-ink bg-[var(--chrome-cta)] px-5 text-[16px] font-semibold text-[var(--chrome-cta-text)] transition-colors duration-[var(--duration-hover)] hover:bg-[var(--chrome-cta-hover)]"
          >
            Contact
          </a>
        </div>
      </header>
    </>
  )
}
