import { useContext, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type RefObject } from 'react'
import photo192 from '../../assets/portrait/portrait-192.webp'
import { useClientState } from '../../lib/hydration'
import { handleLinkClick, usePathname } from '../../router'
import { ChromeContext } from '../../mode/chromeContext'
import { useMode } from '../../mode/context'
import { sketchTried } from '../../mode/mode'
import { ModeSwitch } from '../../mode/ModeSwitch'

/* The dock: one floating bar at the bottom of the screen, the same in every
   mode. Same size, place, order, spacing and hit areas; only its look
   changes, through tokens (index.css, --dock-*): a white pill with a soft
   shadow and orange accents in light and dark, a paper pill with an ink
   hairline in sketch.

   In order: the avatar (home), Work, About, the mode switch (sun, moon,
   pencil, the current one pressed), then Contact as a button. A mode that
   has controls of its own adds them after a divider (sketch: the weather,
   its day and night, Inspect), passed in by its shell (ChromeContext,
   DockExtras); a mode without them shows nothing there.

   Always on screen, centred, 12px above the bottom edge and the home
   indicator. Phones keep one line at 390px: Contact goes (the hero and the
   footer carry it), and the items close up a little. Until sketch mode has
   been tried, a handwritten note to the right of the dock points at the
   pencil (wide screens only, where there is room beside the dock, so it
   never covers the page). */

/** One dock item: 44px tall, 40px on phones. Exported for the modes' extras. */
export const DOCK_ITEM =
  'relative inline-flex h-10 min-w-10 items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 text-[15px] font-medium text-ink-2 ' +
  'transition-colors duration-[var(--duration-hover)] hover:text-ink aria-pressed:bg-raised aria-pressed:text-ink aria-[current=page]:text-ink sm:h-11 sm:min-w-11 sm:px-3'

export function DockDivider() {
  return <span aria-hidden="true" className="mx-0.5 h-6 w-px shrink-0 bg-hairline-strong sm:mx-1" />
}

const LINKS = [
  { href: '/work', label: 'Work', current: (path: string) => path === '/work' || path.startsWith('/work/') },
  { href: '/about', label: 'About', current: (path: string) => path === '/about' },
]

const go = (href: string) => (e: MouseEvent<HTMLElement>) => handleLinkClick(e, href)

export function SiteDock() {
  const { DockExtras } = useContext(ChromeContext)
  const path = usePathname().replace(/(.)\/$/, '$1')
  const bar = useRef<HTMLDivElement>(null)

  return (
    <nav
      aria-label="Main"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(12px+env(safe-area-inset-bottom))] z-[var(--z-dock)] flex justify-center px-3 [view-transition-name:dock]"
    >
      <div
        ref={bar}
        className="pointer-events-auto relative flex h-[54px] max-w-full items-center gap-0.5 rounded-full border border-[var(--dock-line)] bg-surface p-1.5 shadow-[var(--dock-shadow)] sm:h-[58px] sm:gap-1"
      >
        <a href="/" onClick={go('/')} aria-label="Home" aria-current={path === '/' ? 'page' : undefined} className={`${DOCK_ITEM} !px-0`}>
          <img src={photo192} alt="" width={32} height={32} className="size-8 rounded-full bg-raised object-cover object-top" />
        </a>

        {LINKS.map((link) => {
          const current = link.current(path)
          return (
            <a key={link.href} href={link.href} onClick={go(link.href)} aria-current={current ? 'page' : undefined} className={DOCK_ITEM}>
              {link.label}
              {current && <span aria-hidden="true" className="absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-[var(--dock-mark)]" />}
            </a>
          )
        })}

        <DockDivider />
        <ModeSwitch />

        {DockExtras && (
          <>
            <DockDivider />
            <DockExtras />
          </>
        )}

        <a
          href="#contact"
          onClick={go('#contact')}
          className="ms-1 hidden h-11 shrink-0 items-center rounded-full border-[length:var(--dock-cta-border)] border-ink bg-[var(--dock-cta)] px-5 text-[16px] font-semibold text-[var(--dock-cta-text)] transition-colors duration-[var(--duration-hover)] hover:bg-[var(--dock-cta-hover)] sm:inline-flex"
        >
          Contact
        </a>

        <SketchHint bar={bar} />
      </div>
    </nav>
  )
}

/** The "try the sketch mode" note, beside the dock, with an arrow over to
    the pencil. Shown 3 s after load, near the top of the page, until sketch
    has been tried (mode.ts); never in sketch itself. */
function SketchHint({ bar }: { bar: RefObject<HTMLDivElement | null> }) {
  const { mode } = useMode()
  // The server can't know; the note starts after hydration.
  const [untried] = useClientState(false, () => !sketchTried())
  const show = useNoteTiming(untried && mode !== 'sketch')
  const arrow = useRef<SVGSVGElement>(null)

  // The arrow runs from beside the note, over the dock's top edge, to the
  // pencil: measured, since the dock's width differs per mode and font.
  useLayoutEffect(() => {
    const svg = arrow.current
    const pencil = bar.current?.querySelector<HTMLElement>('[data-mode-option="sketch"]')
    if (!show || !svg || !bar.current || !pencil) return
    const box = bar.current.getBoundingClientRect()
    const p = pencil.getBoundingClientRect()
    // The box spans from the pencil's centre to 44px past the dock's edge.
    const width = Math.round(box.right - (p.left + p.width / 2)) + 44
    svg.setAttribute('width', String(width))
    svg.setAttribute('viewBox', `0 0 ${width} 40`)
    svg.querySelector('path')?.setAttribute('d', `M${width - 6} 30C${width - 30} 4 ${Math.round(width * 0.35)} 0 4 22`)
  }, [show, bar])

  if (!show) return null
  return (
    // A nudge for sighted visitors; the pencil's own name says the rest.
    <span aria-hidden="true" className="sketch-hint pointer-events-none absolute inset-y-0 left-full hidden lg:block">
      <svg
        ref={arrow}
        viewBox="0 0 174 40"
        width={174}
        height={40}
        className="absolute bottom-[calc(100%-16px)] right-[-44px] text-ink"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M168 30C144 4 61 0 4 22" />
        <path d="M4 22l1-9M4 22l9-2" />
      </svg>
      <span className="absolute left-12 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-[10px] bg-surface px-2.5 pb-1.5 pt-1 font-hand text-[22px] leading-none text-ink shadow-[var(--shadow-soft)]">
        psst, try the sketch mode
      </span>
    </span>
  )
}

/** The note shows from 3 s after load while the page is near its top. */
function useNoteTiming(enabled: boolean) {
  const [due, setDue] = useState(false)
  const [atTop, setAtTop] = useState(true)
  useEffect(() => {
    if (!enabled) return
    // 3 s after the page loaded, not after the app took over.
    const timer = window.setTimeout(() => setDue(true), Math.max(0, 3000 - performance.now()))
    const onScroll = () => setAtTop(window.scrollY < 120)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [enabled])
  return enabled && due && atTop
}
