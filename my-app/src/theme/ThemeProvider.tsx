import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { ThemeContext, type ThemeMode, type ThemeState } from './context'
import { skyInk } from './skyInk'
import { isNight, liveHour, paletteAt, wrapHour } from './timeOfDay'
import { effectiveWeather, isWeather, periodOf, type Weather } from './weather'

/* One place for time of day, the day/night override and the weather.

   - t follows the visitor's local clock, minute by minute, unless someone
     drags the sun (manual), until they press reset in the dock.
   - The theme follows t (night after 19:45, day from 05:30) unless the dock
     switch overrides it.
   - Weather is chosen separately for day and night; the scene shows the one
     for the current period.
   The override and the weather persist in localStorage (if it's there).

   The colours for text over the sky are written straight onto <html> as CSS
   variables, so the hero reads them without re-rendering while the sun is
   dragged. */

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
  // Pre-rendering at build time pins noon, so the static HTML never depends
  // on when the site was built; the visitor's clock takes over on load.
  const [live, setLive] = useState(() => (import.meta.env.SSR ? 12 : liveHour()))
  const [manualT, setManualT] = useState<number | null>(dev.t ?? null)

  // The live clock, a tick a minute, paused while the tab is hidden.
  useEffect(() => {
    let timer = 0
    const tick = () => {
      setLive(liveHour())
      timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000))
    }
    const onVisible = () => {
      window.clearTimeout(timer)
      if (document.visibilityState === 'visible') tick()
    }
    tick()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  const t = manualT ?? live
  const night = isNight(t)
  const resolved = saved.mode === 'auto' ? (night ? 'dark' : 'light') : saved.mode
  // Development only; the whole override is compiled out of production.
  const forced = import.meta.env.DEV ? dev.forceWeather : undefined
  const weather = forced ?? effectiveWeather(saved.weather, t)
  const palette = useMemo(() => paletteAt(t), [t])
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
  const resetToLive = useCallback(() => {
    setManualT(null)
    setLive(liveHour())
  }, [])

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
