import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { Menu, X } from 'lucide-react'
import { handleLinkClick, usePathname } from '../../router'
import { useSheet } from '../shared/useSheet'
import { SignatureMark } from './SignatureMark'

/* The header, the same in every mode: a floating pill at the top of the
   screen. The signature (home) on the left, Work and About in the middle
   with a dot under the current page, Contact as the primary button on the
   right. Its surface is solid (white, or paper in sketch) so it reads over
   any scene; the look per mode comes from the --chrome-* tokens (index.css).

   Fixed, 12px below the top edge (and the notch). After about 80px of
   scrolling it closes up into a compact pill. The home page's scenery runs
   under it (`overScene`); other pages keep room for it at the top.

   Phones: the signature and a menu button, which opens a full-width sheet
   under the pill with Work, About and Contact (useSheet: focus moves in
   and stays in, Escape or a tap outside closes it).

   First in the page, a skip link to the page's <main id="main">, shown
   when it has keyboard focus. */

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

const CONTACT =
  'items-center justify-center rounded-[12px] border-[length:var(--chrome-cta-border)] border-ink bg-[var(--chrome-cta)] px-5 font-semibold text-[var(--chrome-cta-text)] transition-colors duration-[var(--duration-hover)] hover:bg-[var(--chrome-cta-hover)]'

export function SiteHeader({ overScene = false }: { overScene?: boolean }) {
  const path = usePathname().replace(/(.)\/$/, '$1')
  const compact = useCompact()
  // The page the menu was opened on: a page change closes it.
  const [menuOn, setMenuOn] = useState<string | null>(null)
  const menu = menuOn === path
  const close = useCallback(() => setMenuOn(null), [])
  const sheet = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  useSheet(menu, close, sheet, opener)
  // So does growing past phone width, where the menu has no button.
  useEffect(() => {
    if (!menu) return
    const wide = window.matchMedia('(min-width: 640px)')
    const onChange = () => wide.matches && close()
    wide.addEventListener('change', onChange)
    return () => wide.removeEventListener('change', onChange)
  }, [menu, close])

  return (
    <>
      <a
        href="#main"
        className="sr-only z-[var(--z-overlay)] rounded-[12px] bg-surface px-5 py-3 text-[16px] font-semibold text-ink shadow-[var(--chrome-shadow)] focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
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

          <nav aria-label="Main" className="hidden sm:block">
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

          <a href="#contact" onClick={go('#contact')} className={`${CONTACT} hidden h-11 justify-self-end text-[16px] sm:inline-flex`}>
            Contact
          </a>

          <button
            ref={opener}
            type="button"
            aria-expanded={menu}
            aria-controls="site-menu"
            onClick={() => setMenuOn(menu ? null : path)}
            className="col-start-3 inline-flex h-11 items-center gap-2 justify-self-end rounded-full px-4 text-[16px] font-semibold text-ink transition-colors duration-[var(--duration-hover)] hover:bg-raised aria-expanded:bg-raised sm:hidden"
          >
            {menu ? <X size={20} strokeWidth={2} aria-hidden="true" /> : <Menu size={20} strokeWidth={2} aria-hidden="true" />}
            {menu ? 'Close' : 'Menu'}
          </button>
        </div>
      </header>

      {menu && (
        <>
          <div aria-hidden="true" onClick={close} className="sheet-scrim fixed inset-0 z-[var(--z-tracker)] bg-[var(--scrim)] sm:hidden" />
          <div
            ref={sheet}
            id="site-menu"
            className="sheet-top fixed inset-x-3 top-[calc(12px+env(safe-area-inset-top)+72px)] z-[var(--z-header)] rounded-[24px] border border-[var(--chrome-line)] bg-surface p-3 shadow-[var(--chrome-shadow)] sm:hidden"
          >
            <nav aria-label="Main">
              <ul className="flex flex-col">
                {LINKS.map((link) => {
                  const current = link.current(path)
                  return (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        onClick={(e) => {
                          close()
                          handleLinkClick(e, link.href)
                        }}
                        aria-current={current ? 'page' : undefined}
                        className="flex h-14 items-center gap-3 rounded-[14px] px-4 text-[20px] font-semibold text-ink-2 hover:bg-raised aria-[current=page]:text-ink"
                      >
                        {link.label}
                        {current && <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--chrome-mark)]" />}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </nav>
            <a
              href="#contact"
              onClick={(e) => {
                close()
                handleLinkClick(e, '#contact')
              }}
              className={`${CONTACT} mt-2 flex h-14 text-[18px]`}
            >
              Contact
            </a>
          </div>
        </>
      )}
    </>
  )
}
