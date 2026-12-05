import { useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { CloudFog, CloudRain, CloudSun, Highlighter, Keyboard, Ruler, type LucideIcon } from 'lucide-react'
import { useClientState } from '../../lib/hydration'
import { ChromeContext } from '../../mode/chromeContext'
import { useMode } from '../../mode/context'
import { sketchTried } from '../../mode/mode'
import { SketchSwitch, ToneSwitch } from '../../mode/ModeSwitch'
import { WEATHERS, WEATHER_LABEL, type Weather } from '../../theme/weather'
import { useTools } from '../../tools/context'
import { DockButton, DockDivider, DOCK_ITEM } from './DockButton'

/* The dock: controls and tools only, one floating bar at the bottom of the
   screen, the same in every mode. Same size, place, order and hit areas;
   only its look changes, through the --chrome-* tokens (index.css) it
   shares with the header: a white pill with a soft shadow in light and
   dark, a paper pill with an ink hairline in sketch.

   In order: the two switches (sun and moon for light or dark, in every
   mode; the pencil for sketch on or off), then the tools (the weather,
   Inspect, Critique, and the keyboard shortcuts with their off switch).
   A mode with something of its own adds it after a divider (sketch: the egg
   tracker), passed in by its shell (ChromeContext, DockExtras).

   Always on screen, centred, 12px above the bottom edge and the home
   indicator. Until sketch mode has been tried, a handwritten note to the
   right of the dock points at the pencil (wide screens only, where there
   is room beside the dock, so it never covers the page). */

const WEATHER_ICON: Record<Weather, LucideIcon> = {
  clear: CloudSun,
  monsoon: CloudRain,
  haze: CloudFog,
}

const KEYS = [
  { key: 'N', what: 'Light or dark' },
  { key: 'W', what: 'Weather' },
  { key: 'I', what: 'Inspect' },
  { key: 'C', what: 'Critique' },
]

/** A small menu over the dock. Escape or a press outside closes it. */
function Popover({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    ref.current?.querySelector<HTMLElement>('button, a')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      onClose()
      ref.current?.parentElement?.querySelector<HTMLElement>(':scope > button')?.focus()
    }
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.parentElement?.contains(e.target as Node)) onClose()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      className="absolute bottom-[calc(100%+14px)] left-1/2 z-[var(--z-tracker)] flex min-w-[220px] -translate-x-1/2 flex-col gap-1 rounded-[20px] border border-[var(--chrome-line)] bg-surface p-2 text-ink shadow-[var(--chrome-shadow)]"
    >
      {children}
    </div>
  )
}

export function WeatherMenu() {
  const { weather, setWeather } = useTools()
  const [open, setOpen] = useState(false)
  const Icon = WEATHER_ICON[weather]
  return (
    <div className="relative">
      <DockButton
        label={`Weather: ${WEATHER_LABEL[weather]}`}
        shortcut="W"
        aria-expanded={open}
        data-dock="weather"
        onClick={() => setOpen((o) => !o)}
      >
        <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
        <span aria-hidden="true">{WEATHER_LABEL[weather]}</span>
      </DockButton>
      <Popover open={open} onClose={() => setOpen(false)} label="Weather">
        {WEATHERS.map((option) => {
          const OptionIcon = WEATHER_ICON[option]
          return (
            <button
              key={option}
              type="button"
              aria-pressed={weather === option}
              className={`${DOCK_ITEM} justify-start`}
              onClick={() => {
                setWeather(option)
                setOpen(false)
              }}
            >
              <OptionIcon size={18} strokeWidth={1.75} aria-hidden="true" />
              {WEATHER_LABEL[option]}
            </button>
          )
        })}
      </Popover>
    </div>
  )
}

export function InspectButton() {
  const { tool, setTool } = useTools()
  const on = tool === 'inspect'
  return (
    <DockButton label="Inspect" shortcut="I" aria-pressed={on} onClick={() => setTool(on ? null : 'inspect')}>
      <Ruler size={18} strokeWidth={1.75} aria-hidden="true" />
    </DockButton>
  )
}

export function CritiqueButton() {
  const { tool, setTool } = useTools()
  const on = tool === 'critique'
  return (
    <DockButton label="Critique" shortcut="C" aria-pressed={on} onClick={() => setTool(on ? null : 'critique')}>
      <Highlighter size={18} strokeWidth={1.75} aria-hidden="true" />
    </DockButton>
  )
}

/** The single-key shortcuts: what they are, and their off switch. */
export function ShortcutsMenu() {
  const { shortcuts, setShortcuts } = useTools()
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <DockButton label="Keyboard shortcuts" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Keyboard size={18} strokeWidth={1.75} aria-hidden="true" />
      </DockButton>
      <Popover open={open} onClose={() => setOpen(false)} label="Keyboard shortcuts">
        <div className="flex items-center justify-between gap-4 px-2 pt-1">
          <p id="dock-shortcuts" className="text-[15px] font-medium leading-6">
            Single-key shortcuts
          </p>
          <button
            type="button"
            role="switch"
            aria-checked={shortcuts}
            aria-labelledby="dock-shortcuts"
            onClick={() => setShortcuts(!shortcuts)}
            className="inline-flex h-11 min-w-14 items-center justify-center rounded-full border border-hairline-strong px-3 text-[15px] font-medium transition-colors duration-[var(--duration-hover)] hover:bg-raised"
          >
            {shortcuts ? 'On' : 'Off'}
          </button>
        </div>
        <dl className={`flex flex-col gap-1 px-2 pb-1 text-[15px] leading-6 ${shortcuts ? 'text-ink-2' : 'text-ink-3'}`}>
          {KEYS.map((k) => (
            <div key={k.key} className="flex items-baseline gap-3">
              <dt>
                <kbd className="inline-grid h-6 min-w-6 place-items-center rounded-[6px] border border-hairline-strong px-1.5 font-sans text-[13px] font-semibold text-ink">
                  {k.key}
                </kbd>
              </dt>
              <dd>{k.what}</dd>
            </div>
          ))}
        </dl>
      </Popover>
    </div>
  )
}

export function SiteDock() {
  const { DockExtras } = useContext(ChromeContext)
  const bar = useRef<HTMLDivElement>(null)

  return (
    <aside
      aria-label="Display and tools"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(12px+env(safe-area-inset-bottom))] z-[var(--z-dock)] flex justify-center px-3 [view-transition-name:dock]"
    >
      <div
        ref={bar}
        className="pointer-events-auto relative flex h-[58px] max-w-full items-center gap-1 rounded-full border border-[var(--chrome-line)] bg-surface p-1.5 shadow-[var(--chrome-shadow)]"
      >
        <ToneSwitch />
        <SketchSwitch />
        <DockDivider />
        <WeatherMenu />
        <InspectButton />
        <CritiqueButton />
        <ShortcutsMenu />
        {DockExtras && (
          <>
            <DockDivider />
            <DockExtras />
          </>
        )}
        <SketchHint bar={bar} />
      </div>
    </aside>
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
