import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type RefObject } from 'react'
import { Menu, X } from 'lucide-react'
import { resume } from '../../content/site'
import { ChromeContext } from '../../mode/chromeContext'
import { ModeSwitch } from '../../mode/ModeSwitch'
import { handleLinkClick, usePathname } from '../../router'
import { useSheet } from '../shared/useSheet'
import { ChromeDivider } from './ChromeButton'
import { CritiqueButton, InspectButton, ShortcutsMenu, ToolsMenu, ToolsPanel, WeatherMenu } from './HeaderTools'
import { SignatureMark } from './SignatureMark'

/* The one menu: a floating bar at the top of the screen, the same in every
   mode. In order: the signature (home), Work and About (a dot under the
   current page), Resume (the PDF, in a new tab), the three-way mode switch (sun, moon, pencil), the tools
   (the weather with its name, Inspect, Critique, the keyboard shortcuts),
   sketch's egg tracker, and Contact as the primary button. Its surface is
   solid (white, or paper in sketch) so it reads over any scene; the look
   per mode comes from the --chrome-* tokens (index.css).

   - 1024px and up: everything in the bar.
   - 768 to 1024: the tools fold into one Tools menu.
   - Phones: the signature, the mode switch and a menu button, which opens
     a sheet under the bar with Work, About, Resume, Contact and the tools
     (useSheet: focus moves in and stays in; Escape or a tap outside
     closes it).

   Fixed, 12px below the top edge (and the notch). Only the bar takes the
   pointer; the strip around it lets clicks through to the scene. After
   about 80px of scrolling it closes up to the width of its contents. The
   home page's scenery runs under it (`overScene`); other pages keep room
   for it at the top.

   First in the page, a skip link to the page's <main id="main">, shown
   when it has keyboard focus. */

const LINKS: { href: string; label: string; newTab?: boolean; current: (path: string) => boolean }[] = [
  { href: '/work', label: 'Work', current: (path) => path === '/work' || path.startsWith('/work/') },
  { href: '/about', label: 'About', current: (path) => path === '/about' },
  ...(resume ? [{ href: resume.href, label: 'Resume', newTab: true, current: () => false }] : []),
]

const newTab = (on: boolean | undefined) => (on ? { target: '_blank', rel: 'noopener' } : {})
const NEW_TAB_NOTE = <span className="sr-only"> (PDF, opens in a new tab)</span>

/** Scrolled far enough for the compact bar. */
const COMPACT_AFTER = 80

const go = (href: string) => (e: MouseEvent<HTMLElement>) => handleLinkClick(e, href)

const CONTACT =
  'items-center justify-center rounded-[12px] border-[length:var(--chrome-cta-border)] border-ink bg-[var(--chrome-cta)] px-5 font-semibold text-[var(--chrome-cta-text)] transition-colors duration-[var(--duration-hover)] hover:bg-[var(--chrome-cta-hover)]'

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

/** The bar's width without its stretch, for the compact bar to close up
    to (a width can be animated; "fit the contents" cannot). */
function useFitWidth(bar: RefObject<HTMLDivElement | null>, compact: boolean) {
  useLayoutEffect(() => {
    const el = bar.current
    if (!el) return
    const measure = () => {
      const style = getComputedStyle(el)
      const items = [...el.children].filter((c) => c.getClientRects().length) as HTMLElement[]
      if (!items.length) return
      // From the first item's left edge to the last one's right edge, less
      // the stretch (and one gap) while it is showing.
      let width = items[items.length - 1].getBoundingClientRect().right - items[0].getBoundingClientRect().left
      const stretch = items.find((c) => c.dataset.stretch !== undefined)
      if (stretch) width -= stretch.offsetWidth + parseFloat(style.columnGap || '0')
      width += parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth)
      el.style.setProperty('--bar-fit', `${Math.ceil(width)}px`)
    }
    measure()
    const resize = new ResizeObserver(measure)
    for (const child of el.children) if ((child as HTMLElement).dataset.stretch === undefined) resize.observe(child)
    return () => resize.disconnect()
  }, [bar, compact])
}

export function SiteHeader({ overScene = false }: { overScene?: boolean }) {
  const { HeaderExtras } = useContext(ChromeContext)
  const path = usePathname().replace(/(.)\/$/, '$1')
  const compact = useCompact()
  const bar = useRef<HTMLDivElement>(null)
  useFitWidth(bar, compact)
  // The page the menu was opened on: a page change closes it.
  const [menuOn, setMenuOn] = useState<string | null>(null)
  const menu = menuOn === path
  const close = useCallback(() => setMenuOn(null), [])
  const sheet = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  useSheet(menu, close, sheet, opener)
  // Growing past phone width, where the menu has no button, closes it.
  useEffect(() => {
    if (!menu) return
    const wide = window.matchMedia('(min-width: 768px)')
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
      {/* Pages without the hero's scenery keep room for the bar. */}
      {!overScene && <div aria-hidden="true" className="h-24" />}
      <header className="pointer-events-none fixed inset-x-0 top-[calc(12px+env(safe-area-inset-top))] z-[var(--z-header)] flex justify-center px-3 [view-transition-name:site-header] sm:px-4">
        <div
          ref={bar}
          data-compact={compact || undefined}
          className="site-header group pointer-events-auto flex w-full max-w-[1120px] items-center gap-1 rounded-full border border-[var(--chrome-line)] bg-surface py-2 pe-2 ps-4 shadow-[var(--chrome-shadow)] md:data-[compact]:max-w-[var(--bar-fit)] md:data-[compact]:py-1"
        >
          <a href="/" onClick={go('/')} aria-label="Usaid, home" className="flex h-11 w-fit shrink-0 items-center rounded-[8px] text-ink">
            <SignatureMark className="block h-[40px] w-[47px]" />
          </a>

          <nav aria-label="Main" className="ms-2 hidden shrink-0 md:block">
            <ul className="flex items-center">
              {LINKS.map((link) => {
                const current = link.current(path)
                return (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={go(link.href)}
                      {...newTab(link.newTab)}
                      aria-current={current ? 'page' : undefined}
                      className="relative flex h-11 items-center rounded-full px-2.5 text-[16px] font-semibold text-ink-2 transition-colors duration-[var(--duration-hover)] hover:text-ink aria-[current=page]:text-ink lg:px-3.5"
                    >
                      {link.label}
                      {link.newTab && NEW_TAB_NOTE}
                      {current && <span aria-hidden="true" className="absolute bottom-0.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-[var(--chrome-mark)]" />}
                    </a>
                  </li>
                )
              })}
            </ul>
          </nav>

          {/* The stretch between the links and the controls; gone when compact. */}
          <span aria-hidden="true" data-stretch="" className="min-w-0 flex-1 md:group-data-[compact]:hidden" />

          <ChromeDivider className="hidden md:block" />
          <ModeSwitch hint />
          <ChromeDivider className="hidden md:block" />

          <div className="hidden shrink-0 items-center gap-1 lg:flex">
            <WeatherMenu />
            <InspectButton />
            <CritiqueButton />
            <ShortcutsMenu />
          </div>
          <div className="hidden shrink-0 md:block lg:hidden">
            <ToolsMenu />
          </div>
          {HeaderExtras && (
            <div className="hidden shrink-0 md:block">
              <HeaderExtras />
            </div>
          )}

          <a href="#contact" onClick={go('#contact')} className={`${CONTACT} ms-1 hidden h-11 shrink-0 text-[16px] md:inline-flex`}>
            Contact
          </a>

          <button
            ref={opener}
            type="button"
            aria-expanded={menu}
            aria-controls="site-menu"
            aria-label={menu ? 'Close menu' : 'Menu'}
            onClick={() => setMenuOn(menu ? null : path)}
            className="inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-ink transition-colors duration-[var(--duration-hover)] hover:bg-raised aria-expanded:bg-raised md:hidden"
          >
            {menu ? <X size={20} strokeWidth={2} aria-hidden="true" /> : <Menu size={20} strokeWidth={2} aria-hidden="true" />}
          </button>
        </div>
      </header>

      {menu && (
        <>
          <div aria-hidden="true" onClick={close} className="fixed inset-0 z-[var(--z-tracker)] bg-[var(--scrim)] md:hidden" />
          <div
            ref={sheet}
            id="site-menu"
            data-lenis-prevent=""
            className="fixed inset-x-3 top-[calc(12px+env(safe-area-inset-top)+70px)] z-[var(--z-header)] max-h-[calc(100svh-100px)] overflow-y-auto overscroll-contain rounded-[24px] border border-[var(--chrome-line)] bg-surface p-3 text-ink shadow-[var(--chrome-shadow)] md:hidden"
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
                          handleLinkClick(e, link.href)
                          close()
                        }}
                        {...newTab(link.newTab)}
                        aria-current={current ? 'page' : undefined}
                        className="flex h-14 items-center gap-3 rounded-[14px] px-4 text-[20px] font-semibold text-ink-2 hover:bg-raised aria-[current=page]:text-ink"
                      >
                        {link.label}
                        {link.newTab && NEW_TAB_NOTE}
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
            <div className="mt-3 border-t border-hairline px-1 pt-4">
              {/* The shortcuts need a keyboard; phones leave them out. */}
              <ToolsPanel onPick={close} shortcuts={false} />
              {HeaderExtras && (
                <div className="mt-4 border-t border-hairline pt-3">
                  <HeaderExtras inline />
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </>
  )
}
