import type { MouseEvent } from 'react'
import { handleLinkClick, usePathname } from '../../router'
import { SignatureMark } from '../layout/SignatureMark'
import { ModeSwitch } from '../../mode/ModeSwitch'
import type { HeaderProps } from '../../mode/chromeContext'

/* The default site's navigation: a floating dock at the bottom of the
   screen, like sketch mode's. The signature (home), the three pages with a
   dot under the current one, the mode switch, then Contact. It sits 16px
   above the bottom edge, clear of the home indicator (safe area), and the
   footer leaves room under itself so the dock never covers it. The top of
   the page is left to the hero's scenery.

   Phones keep one line at 390px: the Contact button goes (the hero and the
   footer both carry it). */

const LINKS = [
  { href: '/', label: 'Home', current: (path: string) => path === '/' },
  { href: '/about', label: 'About', current: (path: string) => path === '/about' },
  { href: '/work', label: 'Work', current: (path: string) => path === '/work' || path.startsWith('/work/') },
]

const go = (href: string) => (e: MouseEvent<HTMLElement>) => handleLinkClick(e, href)

export function DefaultNav({ overScene = false }: HeaderProps) {
  const path = usePathname().replace(/(.)\/$/, '$1')

  return (
    <>
      {/* Pages without the hero's scenery start a little below the top. */}
      {!overScene && <div aria-hidden="true" className="h-10 sm:h-16" />}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-[calc(16px+env(safe-area-inset-bottom))] z-[var(--z-dock)] flex justify-center px-3"
      >
        <div className="flex h-14 max-w-full items-center gap-1 rounded-full border border-hairline bg-surface py-1.5 pe-1.5 ps-3 shadow-[var(--shadow-soft)] sm:h-16 sm:gap-3 sm:pe-2 sm:ps-4">
          <a href="/" onClick={go('/')} aria-label="Usaid, home" className="block shrink-0 rounded-[8px] text-ink">
            <SignatureMark className="block h-[34px] w-[40px] sm:h-[40px] sm:w-[47px]" />
          </a>

          <ul className="flex items-center sm:gap-1">
            {LINKS.map((link) => {
              const current = link.current(path)
              return (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={go(link.href)}
                    aria-current={current ? 'page' : undefined}
                    className="relative flex h-11 items-center rounded-full px-2 text-[15px] font-semibold text-ink-2 transition-colors duration-[var(--duration-hover)] hover:text-ink aria-[current=page]:text-ink sm:px-3 sm:text-[16px]"
                  >
                    {link.label}
                    {current && (
                      <span aria-hidden="true" className="absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-accent" />
                    )}
                  </a>
                </li>
              )
            })}
          </ul>

          <span aria-hidden="true" className="h-6 w-px shrink-0 bg-hairline-strong" />
          <ModeSwitch hint />

          <a
            href="#contact"
            onClick={go('#contact')}
            className="hidden h-11 shrink-0 items-center rounded-[12px] border-3 border-ink bg-accent px-5 text-[16px] font-semibold text-on-accent transition-colors duration-[var(--duration-hover)] hover:bg-accent-hover sm:inline-flex"
          >
            Contact
          </a>
        </div>
      </nav>
    </>
  )
}
