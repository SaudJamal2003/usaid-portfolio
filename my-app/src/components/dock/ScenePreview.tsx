import { useEffect, useRef, useState, type ReactNode } from 'react'
import { crossFadeScene } from '../../theme/transition'
import { SlidersHorizontal, X } from 'lucide-react'
import { COLOUR_STYLE_ENABLED, useTheme } from '../../theme/context'
import { DAY_WEATHER, NIGHT_WEATHER, WEATHER_LABEL, periodOf, type Weather } from '../../theme/weather'

/* A side panel for Usaid to flip through the scene's states: every weather
   and the theme. A review tool, not part of the site a
   visitor sees: it shows in development, or on any build when the URL has
   ?preview (remembered for the rest of the browser session). */

const SESSION_KEY = 'usaid:scene-preview'

function previewEnabled() {
  if (import.meta.env.DEV) return true
  try {
    if (new URLSearchParams(window.location.search).has('preview')) {
      sessionStorage.setItem(SESSION_KEY, '1')
      return true
    }
    return sessionStorage.getItem(SESSION_KEY) === '1'
  } catch {
    return false
  }
}

const OPTION =
  'inline-flex h-9 items-center justify-center whitespace-nowrap rounded-[8px] border border-hairline px-3 text-[14px] font-medium text-ink-2 ' +
  'transition-colors duration-[var(--duration-hover)] hover:bg-raised hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bg'

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-[14px] leading-5 text-ink-3">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  )
}

export function ScenePreview() {
  const [enabled] = useState(previewEnabled)
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const { weather, setWeather, night, mode, setMode, style, setStyle } = useTheme()

  useEffect(() => {
    if (!open) return
    panelRef.current?.querySelector<HTMLElement>('button')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  if (!enabled) return null

  // A weather belongs to day or night; picking one from the other period
  // switches the theme too, so the choice is always visible.
  const pickWeather = (w: Weather) =>
    crossFadeScene(() => {
      const wantsNight = periodOf(w) === 'night'
      if (wantsNight !== night) setMode(wantsNight ? 'dark' : 'light')
      setWeather(w)
    })

  return (
    <div className="fixed right-0 top-1/2 z-[var(--z-dock)] flex -translate-y-1/2 items-start [view-transition-name:scene-preview]">
      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Scene preview"
          className="me-2 flex w-[300px] flex-col gap-5 rounded-[20px] border border-hairline bg-surface p-5 shadow-card"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold leading-6 text-ink">Scene preview</h2>
            <button type="button" aria-label="Close" className={`${OPTION} w-9 px-0`} onClick={() => setOpen(false)}>
              <X size={16} strokeWidth={1.5} aria-hidden />
            </button>
          </div>

          <Group title="Day weather">
            {DAY_WEATHER.map((w) => (
              <button key={w} type="button" aria-pressed={weather === w} className={OPTION} onClick={() => pickWeather(w)}>
                {WEATHER_LABEL[w]}
              </button>
            ))}
          </Group>

          <Group title="Night weather">
            {NIGHT_WEATHER.map((w) => (
              <button key={w} type="button" aria-pressed={weather === w} className={OPTION} onClick={() => pickWeather(w)}>
                {WEATHER_LABEL[w]}
              </button>
            ))}
          </Group>

          {COLOUR_STYLE_ENABLED && (
            <Group title="Style">
              {(['ink', 'colour'] as const).map((option) => (
                <button key={option} type="button" aria-pressed={style === option} className={OPTION} onClick={() => crossFadeScene(() => setStyle(option))}>
                  {option === 'ink' ? 'Ink' : 'Colour'}
                </button>
              ))}
            </Group>
          )}

          <Group title="Theme">
            {(['auto', 'light', 'dark'] as const).map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} className={OPTION} onClick={() => crossFadeScene(() => setMode(m))}>
                {m === 'auto' ? 'Follow the system' : m === 'light' ? 'Light' : 'Dark'}
              </button>
            ))}
          </Group>
        </div>
      )}

      <button
        type="button"
        aria-expanded={open}
        aria-label="Scene preview"
        onClick={() => setOpen((o) => !o)}
        className="flex h-28 w-11 flex-col items-center justify-center gap-2 rounded-s-[12px] border border-e-0 border-hairline bg-surface text-ink-2 shadow-card transition-colors duration-[var(--duration-hover)] hover:text-ink"
      >
        <SlidersHorizontal size={18} strokeWidth={1.5} aria-hidden />
        <span className="text-[13px] font-medium [writing-mode:vertical-rl]">Preview</span>
      </button>
    </div>
  )
}
