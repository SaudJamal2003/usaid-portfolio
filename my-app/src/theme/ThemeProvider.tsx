import { useCallback, useLayoutEffect, useState, type ReactNode } from 'react'
import { COLOUR_STYLE_ENABLED, ThemeContext, type SceneStyle, type ThemeState } from './context'
import { useClientState } from '../lib/hydration'
import { useTools } from '../tools/context'
import { dayHour } from './timeOfDay'
import { isWeather } from './weather'

/* Sketch mode's scene state: the sun, the weather and the style.

   - Sketch is one look, paper by day: the scene is always the day scene.
   - t is where the sun sits: a fixed morning sun, unless someone drags it
     (manual), across the day from sunrise to sunset.
   - Weather (clear, monsoon, haze) is the header's tool (tools/), one choice
     for every mode and both tones.
   The style persists in localStorage (if it's there).
   Text over the sky uses --sky-ink, one fixed value per theme (index.css). */

/** The hour the scene is drawn at: a morning sun. */
const SCENE_HOUR = 10.5

type Saved = { style: SceneStyle }

const STORAGE_KEY = 'usaid:theme'
const DEFAULTS: Saved = { style: 'ink' }

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    const style: SceneStyle = COLOUR_STYLE_ENABLED && raw?.style === 'colour' ? 'colour' : DEFAULTS.style
    return { style }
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

/* In development, ?t=16.5 pins the sun, ?wx=monsoon forces a
   weather without saving it and ?style=colour the style. None of this
   exists in a production build. */
function devOverrides() {
  if (!import.meta.env.DEV) return {}
  const q = new URLSearchParams(window.location.search)
  const t = q.has('t') ? Number(q.get('t')) : undefined
  const forced = q.get('wx')
  const style = q.get('style')
  return {
    forceWeather: isWeather(forced) ? forced : undefined,
    t: t !== undefined && Number.isFinite(t) ? dayHour(t) : undefined,
    style: style === 'ink' || style === 'colour' ? (style as SceneStyle) : undefined,
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dev] = useState(devOverrides)
  const [saved, setSaved] = useClientState<Saved>(DEFAULTS, () => {
    const loaded = load()
    if (dev.style) loaded.style = dev.style
    return loaded
  })
  const [manualT, setManualT] = useState<number | null>(dev.t ?? null)

  const tools = useTools()
  // Where the sun sits when nobody has moved it.
  const t = manualT ?? SCENE_HOUR
  // Development only; the whole override is compiled out of production.
  const forced = import.meta.env.DEV ? dev.forceWeather : undefined
  const weather = forced ?? tools.weather
  // The style onto <html>: everything else reads tokens.
  useLayoutEffect(() => {
    document.documentElement.dataset.style = saved.style
  }, [saved.style])

  const setStyle = useCallback((style: SceneStyle) => {
    setSaved((s) => {
      const next = { ...s, style }
      save(next)
      return next
    })
  }, [setSaved])

  const setWeather = tools.setWeather

  const setHour = useCallback((h: number) => setManualT(dayHour(h)), [])

  const value: ThemeState = {
    t,
    manual: manualT !== null,
    setHour,
    weather,
    setWeather,
    style: saved.style,
    setStyle,
  }

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
