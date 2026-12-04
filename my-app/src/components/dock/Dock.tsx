import { useEffect, useRef, useState, type ReactNode } from 'react'
import { crossFadeScene } from '../../theme/transition'
import {
  CloudFog,
  CloudLightning,
  CloudRain,
  Menu,
  Palette,
  MessageCircle,
  MoonStar,
  SunMoon,
  Ruler,
  Star,
  Sun,
  ThermometerSun,
  type LucideIcon,
} from 'lucide-react'
import portraitFallback from '../../assets/figma/hero-portrait.png'
import { useContent } from '../../content/context'
import { optimisedSources } from '../../content/media'
import { contact, filled } from '../../content/site'
import { handleLinkClick } from '../../router'
import { useEggs } from '../../eggs/context'
import { useKeyShortcut } from '../../eggs/useKeyShortcut'
import { COLOUR_STYLE_ENABLED, useTheme } from '../../theme/context'
import { DAY_WEATHER, NIGHT_WEATHER, WEATHER_LABEL, type Weather } from '../../theme/weather'

/* The floating dock, on every page. It replaces most of the top nav.

   Left: avatar (home), WhatsApp once the number exists.
   Middle: case studies with their real count, and About.
   Right: weather (egg 3, and egg 4 at night), the day/night switch (egg 2),
   and the inspect toggle. The Karachi clock lives in the footer.
   Phones: avatar, a menu, and the theme switch. */

const ICON = { size: 18, strokeWidth: 1.5, 'aria-hidden': true } as const

const WEATHER_ICON: Record<Weather, LucideIcon> = {
  clear: Sun,
  monsoon: CloudRain,
  heatwave: ThermometerSun,
  fog: CloudFog,
  starry: Star,
  storm: CloudLightning,
  'chaand-raat': MoonStar,
}

const ITEM =
  'inline-flex h-11 min-w-11 items-center justify-center gap-2 whitespace-nowrap rounded-[12px] px-3 text-[15px] font-medium text-ink-2 ' +
  'transition-colors duration-[var(--duration-hover)] hover:bg-raised hover:text-ink aria-pressed:bg-raised aria-pressed:text-ink'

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
  const { markFound } = useEggs()
  const { weather, setWeather, night } = useTheme()
  const [open, setOpen] = useState(false)
  const options = night ? NIGHT_WEATHER : DAY_WEATHER
  const Icon = WEATHER_ICON[weather]
  return (
    <div className="relative">
      <button
        type="button"
        className={ITEM}
        aria-expanded={open}
        aria-label={`Weather: ${WEATHER_LABEL[weather]}`}
        onClick={() => setOpen((o) => !o)}
        data-egg="weather"
      >
        <Icon {...ICON} />
        {!compact && <span>{WEATHER_LABEL[weather]}</span>}
      </button>
      <Popover open={open} onClose={() => setOpen(false)} label="Weather">
        {options.map((option) => {
          const OptionIcon = WEATHER_ICON[option]
          return (
            <button
              key={option}
              type="button"
              aria-pressed={weather === option}
              className={`${ITEM} justify-start`}
              onClick={(e) => {
                setWeather(option)
                // Eggs 3 and 4: any weather, and chaand raat itself.
                markFound('weather', e.currentTarget)
                if (option === 'chaand-raat') markFound('chaand-raat', e.currentTarget)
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

function ThemeSwitch() {
  const { markFound } = useEggs()
  const { resolved, setMode } = useTheme()
  const dark = resolved === 'dark'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Night mode"
      className={ITEM}
      onClick={(e) => {
        crossFadeScene(() => setMode(dark ? 'light' : 'dark'))
        markFound('day-night', e.currentTarget)
      }}
      data-egg="day-night"
    >
      {/* One icon for the switch, distinct from the weather's sun. */}
      <SunMoon {...ICON} />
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

function Avatar() {
  const content = useContent()
  const src = content?.hero?.portrait?.url ?? portraitFallback
  const sources = optimisedSources(src)
  return (
    <a href="/" onClick={(e) => handleLinkClick(e, '/')} aria-label="Home" className={`${ITEM} px-1.5`}>
      <picture>
        {/* The hero portrait's own files: already loaded, not a second copy. */}
        {sources && <source srcSet={sources.avif} type="image/avif" />}
        {sources && <source srcSet={sources.webp} type="image/webp" />}
        <img src={src} alt="" width={32} height={32} className="size-8 rounded-full bg-surface object-cover object-top" />
      </picture>
    </a>
  )
}

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-6 w-px bg-hairline-strong" />
}

/* N switches day and night from anywhere (egg 2's shortcut, listed in the
   tracker's hint). The "found!" lands on whichever switch is on screen. */
function useDayNightShortcut() {
  const { markFound } = useEggs()
  const { resolved, setMode } = useTheme()
  useKeyShortcut('n', () => {
    crossFadeScene(() => setMode(resolved === 'dark' ? 'light' : 'dark'))
    const shown = [...document.querySelectorAll('[data-egg="day-night"]')].find((el) => el.getClientRects().length > 0)
    markFound('day-night', shown)
  })
}

/* W opens (or closes) the weather menu on whichever dock is on screen, with
   focus on its first option, so eggs 3 and 4 are a few keys away. */
function useWeatherShortcut() {
  useKeyShortcut('w', () => {
    const shown = [...document.querySelectorAll<HTMLElement>('[data-egg="weather"]')].find(
      (el) => el.getClientRects().length > 0,
    )
    shown?.click()
  })
}

export function Dock() {
  useDayNightShortcut()
  useWeatherShortcut()
  const content = useContent()
  const caseStudies = content?.projects.filter((p) => p.caseStudySlug).length ?? 1
  const whatsapp = filled(contact.whatsapp)
  const [menuOpen, setMenuOpen] = useState(false)

  const links = (
    <>
      <a href="/#work" onClick={(e) => handleLinkClick(e, '/#work')} className={ITEM}>
        Case studies <span className="text-ink-3 tabular-nums">{caseStudies}</span>
      </a>
      <a href="/about" onClick={(e) => handleLinkClick(e, '/about')} className={ITEM}>
        About
      </a>
    </>
  )

  return (
    <nav
      aria-label="Dock"
      className="fixed bottom-4 left-1/2 z-[var(--z-dock)] flex [view-transition-name:dock] max-w-[calc(100%-32px)] -translate-x-1/2 items-center gap-1 rounded-[20px] border border-hairline bg-surface p-1.5 shadow-card"
    >
      <Avatar />
      {whatsapp && (
        <a href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" aria-label="WhatsApp" className={ITEM}>
          <MessageCircle {...ICON} />
        </a>
      )}

      {/* Desktop */}
      <div className="hidden items-center gap-1 lg:flex">
        <Divider />
        {links}
        <Divider />
        <WeatherMenu />
        <ThemeSwitch />
        {COLOUR_STYLE_ENABLED && <StyleToggle />}
        <InspectToggle />
      </div>

      {/* Phones */}
      <div className="flex items-center gap-1 lg:hidden">
        <div className="relative">
          <button type="button" className={ITEM} aria-expanded={menuOpen} aria-label="Menu" onClick={() => setMenuOpen((o) => !o)}>
            <Menu {...ICON} />
          </button>
          <Popover open={menuOpen} onClose={() => setMenuOpen(false)} label="Menu">
            {links}
          </Popover>
        </div>
        <WeatherMenu compact />
        <ThemeSwitch />
        {COLOUR_STYLE_ENABLED && <StyleToggle compact />}
      </div>
    </nav>
  )
}
