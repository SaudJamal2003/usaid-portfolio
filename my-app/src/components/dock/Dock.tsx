import { useEffect, useRef, useState, type ReactNode } from 'react'
import { crossFadeScene } from '../../theme/transition'
import { CloudFog, CloudRain, Palette, SlidersHorizontal, SunMoon, Ruler, Sun, type LucideIcon } from 'lucide-react'
import { usePathname } from '../../router'
import { useEggs } from '../../eggs/context'
import { useKeyShortcut } from '../../eggs/useKeyShortcut'
import { COLOUR_STYLE_ENABLED, useTheme } from '../../theme/context'
import { WEATHERS, WEATHER_LABEL, type Weather } from '../../theme/weather'
import { DOCK_ITEM as ITEM } from '../shared/SiteDock'

/* Sketch mode's own controls in the dock (shared/SiteDock.tsx), after its
   divider: the weather (clear, monsoon, haze: each visibly redraws the
   scene, so only on the home page, where the scene is), the scene's day
   and night (sketch's own, apart from the site's light and dark), and the
   inspect toggle (egg 13, wide screens with a fine pointer). Weather and
   day/night are ambience, not eggs. The Karachi clock lives in the footer.
   Phones have room for one more item: the weather and day/night share a
   menu there. */

const ICON = { size: 18, strokeWidth: 1.5, 'aria-hidden': true } as const

const WEATHER_ICON: Record<Weather, LucideIcon> = {
  clear: Sun,
  monsoon: CloudRain,
  haze: CloudFog,
}

function Popover({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    ref.current?.querySelector<HTMLElement>('button, a')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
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
      className="absolute bottom-[calc(100%+12px)] left-1/2 flex min-w-[200px] -translate-x-1/2 flex-col gap-1 rounded-[16px] border border-hairline bg-surface p-2 shadow-card"
    >
      {children}
    </div>
  )
}

function WeatherMenu({ compact = false }: { compact?: boolean }) {
  const { weather, setWeather } = useTheme()
  const [open, setOpen] = useState(false)
  const Icon = WEATHER_ICON[weather]
  return (
    <div className="relative">
      <button
        type="button"
        className={ITEM}
        aria-expanded={open}
        aria-label={`Weather: ${WEATHER_LABEL[weather]}`}
        onClick={() => setOpen((o) => !o)}
        data-dock="weather"
      >
        <Icon {...ICON} />
        {!compact && <span>{WEATHER_LABEL[weather]}</span>}
      </button>
      <Popover open={open} onClose={() => setOpen(false)} label="Weather">
        {WEATHERS.map((option) => {
          const OptionIcon = WEATHER_ICON[option]
          return (
            <button
              key={option}
              type="button"
              aria-pressed={weather === option}
              className={`${ITEM} justify-start`}
              onClick={() => {
                crossFadeScene(() => setWeather(option))
                setOpen(false)
              }}
            >
              <OptionIcon {...ICON} />
              {WEATHER_LABEL[option]}
            </button>
          )
        })}
      </Popover>
    </div>
  )
}

function ThemeSwitch({ label = false }: { label?: boolean }) {
  const { resolved, setMode } = useTheme()
  const dark = resolved === 'dark'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={label ? undefined : 'Night scene'}
      className={label ? `${ITEM} justify-start` : ITEM}
      onClick={() => crossFadeScene(() => setMode(dark ? 'light' : 'dark'))}
    >
      {/* One icon for the switch, distinct from the weather's sun. */}
      <SunMoon {...ICON} />
      {label && 'Night scene'}
    </button>
  )
}

/* The hero's style: the engraving's lines alone (Ink, the default) or with
   watercolour washes under them (Colour). The accent follows it. Desktop
   shows both words; phones get one switch. */
function StyleToggle({ compact = false }: { compact?: boolean }) {
  const { style, setStyle } = useTheme()
  const pick = (next: typeof style) => crossFadeScene(() => setStyle(next))
  if (compact) {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={style === 'colour'}
        aria-label="Colour"
        className={ITEM}
        onClick={() => pick(style === 'colour' ? 'ink' : 'colour')}
      >
        <Palette {...ICON} />
      </button>
    )
  }
  return (
    <div role="group" aria-label="Scene style" className="flex items-center rounded-[12px] bg-raised p-0.5">
      {(['ink', 'colour'] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={style === option}
          onClick={() => pick(option)}
          className="h-9 rounded-[10px] px-3 text-[15px] font-medium text-ink-2 transition-colors duration-[var(--duration-hover)] hover:text-ink aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-card"
        >
          {option === 'ink' ? 'Ink' : 'Colour'}
        </button>
      ))}
    </div>
  )
}

/* Egg 13's dock entry: the ruler opens inspect mode (desktop dock only;
   the egg needs a fine pointer). */
function InspectToggle() {
  const { mode, setMode } = useEggs()
  const on = mode === 'inspect'
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Inspect mode"
      className={ITEM}
      onClick={() => setMode(on ? null : 'inspect')}
      data-egg="inspect"
    >
      <Ruler {...ICON} />
    </button>
  )
}

/* N switches day and night from anywhere. */
function useDayNightShortcut() {
  const { resolved, setMode } = useTheme()
  useKeyShortcut('n', () => crossFadeScene(() => setMode(resolved === 'dark' ? 'light' : 'dark')))
}

/* W opens (or closes) the weather menu on whichever dock is on screen, with
   focus on its first option. */
function useWeatherShortcut() {
  useKeyShortcut('w', () => {
    const shown = [...document.querySelectorAll<HTMLElement>('[data-dock="weather"]')].find(
      (el) => el.getClientRects().length > 0,
    )
    shown?.click()
  })
}

/* Phones: the weather and the scene's day and night in one menu. */
function SceneMenu() {
  const { weather, setWeather } = useTheme()
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button type="button" className={ITEM} aria-expanded={open} aria-label="Scene" onClick={() => setOpen((o) => !o)} data-dock="weather">
        <SlidersHorizontal {...ICON} />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} label="Scene">
        {WEATHERS.map((option) => {
          const OptionIcon = WEATHER_ICON[option]
          return (
            <button
              key={option}
              type="button"
              aria-pressed={weather === option}
              className={`${ITEM} justify-start`}
              onClick={() => {
                crossFadeScene(() => setWeather(option))
                setOpen(false)
              }}
            >
              <OptionIcon {...ICON} />
              {WEATHER_LABEL[option]}
            </button>
          )
        })}
        <ThemeSwitch label />
      </Popover>
    </div>
  )
}

export function SketchDockExtras() {
  useDayNightShortcut()
  useWeatherShortcut()
  // The weather only redraws the home page's scene; elsewhere it would do
  // nothing visible, so the dock leaves it out.
  const home = usePathname().replace(/(.)\/$/, '$1') === '/'

  return (
    <>
      {/* Wide screens */}
      <div className="hidden items-center gap-1 lg:flex">
        {home && <WeatherMenu />}
        <ThemeSwitch />
        {COLOUR_STYLE_ENABLED && <StyleToggle />}
        <InspectToggle />
      </div>

      {/* Phones and tablets */}
      <div className="flex items-center lg:hidden">
        {home ? <SceneMenu /> : <ThemeSwitch />}
        {COLOUR_STYLE_ENABLED && <StyleToggle compact />}
      </div>
    </>
  )
}
