import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { ThemeContext, type ThemeMode, type ThemeState } from './context'
import { skyInk } from './skyInk'
import { paletteAt, wrapHour } from './timeOfDay'
import { isWeather, periodOf, type Weather } from './weather'

/* One place for the theme, the scene and the weather.

   - The theme follows the system preference unless the dock switch
     overrides it. Light shows the day scene, dark the night scene: the
     theme is the only thing that picks the scene.
   - t is only where the sun or the moon sits: a fixed morning sun by day
     and a late moon by night, unless someone drags it (manual).
   - Weather is chosen separately for day and night; the scene shows the one
     for the current scene.
   The override and the weather persist in localStorage (if it's there).

   The colours for text over the sky are written straight onto <html> as CSS
   variables, so the hero reads them without re-rendering while the sun is
   dragged. */

/** The hour each scene is drawn at: a morning sun, a late moon. */
const SCENE_HOUR = { day: 10.5, night: 1 }

type Saved = { mode: ThemeMode; weather: { day: Weather; night: Weather } }

const STORAGE_KEY = 'usaid:theme'
const DEFAULTS: Saved = { mode: 'auto', weather: { day: 'clear', night: 'starry' } }

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    const mode: ThemeMode = ['auto', 'light', 'dark'].includes(raw?.mode) ? raw.mode : DEFAULTS.mode
    const day = isWeather(raw?.weather?.day) && periodOf(raw.weather.day) === 'day' ? raw.weather.day : DEFAULTS.weather.day
    const night = isWeather(raw?.weather?.night) && periodOf(raw.weather.night) === 'night' ? raw.weather.night : DEFAULTS.weather.night
    return { mode, weather: { day, night } }
  } catch {
    return DEFAULTS
  }
}

function save(saved: Saved) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
  } catch {
    /* Private mode or blocked storage: the choice lasts for this page only. */
  }
}

/* In development, ?t=18.75&weather=fog&mode=dark pin the scene, so every
   palette and weather can be checked and screenshotted on demand. ?wx=storm
   forces a weather at any hour, for testing combinations the site never
   shows. None of this exists in a production build. */
function devOverrides() {
  if (!import.meta.env.DEV) return {}
  const q = new URLSearchParams(window.location.search)
  const t = q.has('t') ? Number(q.get('t')) : undefined
  const weather = q.get('weather')
  const mode = q.get('mode')
  const forced = q.get('wx')
  // Round 1 palette review: ?palette=marigold|sea|chili (index.css).
  const palette = q.get('palette')
  if (palette) document.documentElement.dataset.palette = palette
  return {
    forceWeather: isWeather(forced) ? forced : undefined,
    t: t !== undefined && Number.isFinite(t) ? wrapHour(t) : undefined,
    weather: isWeather(weather) ? weather : undefined,
    mode: mode === 'light' || mode === 'dark' || mode === 'auto' ? (mode as ThemeMode) : undefined,
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dev] = useState(devOverrides)
  const [saved, setSaved] = useState<Saved>(() => {
    const loaded = load()
    if (dev.mode) loaded.mode = dev.mode
    if (dev.weather) loaded.weather = { ...loaded.weather, [periodOf(dev.weather)]: dev.weather }
    return loaded
  })
  const [manualT, setManualT] = useState<number | null>(dev.t ?? null)

  // The system preference, followed live. Pre-rendering assumes light.
  const [systemDark, setSystemDark] = useState(
    () => !import.meta.env.SSR && window.matchMedia('(prefers-color-scheme: dark)').matches,
  )
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setSystemDark(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const resolved = saved.mode === 'auto' ? (systemDark ? 'dark' : 'light') : saved.mode
  const night = resolved === 'dark'
  // Where the sun or moon sits when nobody has moved it.
  const t = manualT ?? (night ? SCENE_HOUR.night : SCENE_HOUR.day)
  // Development only; the whole override is compiled out of production.
  const forced = import.meta.env.DEV ? dev.forceWeather : undefined
  const weather = forced ?? (night ? saved.weather.night : saved.weather.day)
  // One fixed palette per scene, for the weather and the sky ink.
  const palette = useMemo(() => paletteAt(night ? SCENE_HOUR.night : SCENE_HOUR.day), [night])
  const ink = useMemo(() => skyInk(palette, weather), [palette, weather])

  // Theme and sky-ink onto <html>: everything else reads tokens. A layout
  // effect, so a switch inside a view transition lands in the same frame
  // as the scene it goes with (theme/transition.ts).
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = resolved
    root.style.setProperty('--sky-ink', ink.ink)
    root.style.setProperty('--sky-accent', ink.accent)
    root.dataset.skyUnderline = String(ink.accentUnderline)
  }, [resolved, ink])

  const setMode = useCallback((mode: ThemeMode) => {
    setSaved((s) => {
      const next = { ...s, mode }
      save(next)
      return next
    })
  }, [])

  const setWeather = useCallback((w: Weather) => {
    setSaved((s) => {
      const next = { ...s, weather: { ...s.weather, [periodOf(w)]: w } }
      save(next)
      return next
    })
  }, [])

  const setHour = useCallback((h: number) => setManualT(wrapHour(h)), [])
  const resetToLive = useCallback(() => setManualT(null), [])

  const value: ThemeState = {
    t,
    manual: manualT !== null,
    setHour,
    resetToLive,
    mode: saved.mode,
    setMode,
    resolved,
    night,
    weather,
    setWeather,
    palette,
    ink,
  }

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
