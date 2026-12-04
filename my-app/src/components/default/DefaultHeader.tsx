import type { MouseEvent } from 'react'
import { handleLinkClick, usePathname } from '../../router'
import { SignatureMark } from '../layout/SignatureMark'
import { ModeSwitch } from '../../mode/ModeSwitch'
import type { HeaderProps } from '../../mode/chromeContext'

/* The default site's header: a floating pill, fixed at the top. The
   signature (home) on the left, the three pages in the middle with a dot
   under the current one, then the mode switch and Contact on the right.

   On the home page it floats over the top band (overScene); elsewhere a
   spacer of its height keeps the page's first line clear of it. Phones drop
   the Contact button (the hero and the footer both carry it) so the pill
   keeps everything else on one line. */

const LINKS = [
  { href: '/', label: 'Home', current: (path: string) => path === '/' },
  { href: '/about', label: 'About', current: (path: string) => path === '/about' },
  { href: '/work', label: 'Work', current: (path: string) => path === '/work' || path.startsWith('/work/') },
]

const go = (href: string) => (e: MouseEvent<HTMLElement>) => handleLinkClick(e, href)

export function DefaultHeader({ overScene = false }: HeaderProps) {
  const path = usePathname().replace(/(.)\/$/, '$1')

  return (
    <>
      <header className="fixed inset-x-0 top-3 z-[var(--z-header)] px-3 sm:top-4 sm:px-6">
        <nav
          aria-label="Main"
          className="mx-auto flex h-14 w-full max-w-[1120px] items-center justify-between gap-2 rounded-full border border-hairline-strong bg-surface py-1.5 pe-1.5 ps-3 shadow-card sm:h-16 sm:pe-2 sm:ps-5"
        >
          <a href="/" onClick={go('/')} aria-label="Usaid, home" className="block shrink-0 rounded-[8px] text-ink">
            <SignatureMark className="block h-[34px] w-[40px] sm:h-[40px] sm:w-[47px]" />
          </a>

          <ul className="flex items-center gap-0.5 sm:gap-2">
            {LINKS.map((link) => {
              const current = link.current(path)
              return (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={go(link.href)}
                    aria-current={current ? 'page' : undefined}
                    className="relative flex h-11 items-center rounded-full px-2 text-[15px] font-medium text-ink-2 transition-colors duration-[var(--duration-hover)] hover:text-ink aria-[current=page]:text-ink sm:px-3 sm:text-[16px]"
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

          <div className="flex shrink-0 items-center gap-2">
            <ModeSwitch hint />
            <a
              href="#contact"
              onClick={go('#contact')}
              className="hidden h-11 items-center rounded-full border-2 border-ink bg-accent px-5 text-[16px] font-semibold text-on-accent transition-colors duration-[var(--duration-hover)] hover:bg-accent-hover sm:inline-flex"
            >
              Contact
            </a>
          </div>
        </nav>
      </header>
      {!overScene && <div aria-hidden="true" className="h-[88px] sm:h-[104px]" />}
    </>
  )
}
