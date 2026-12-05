import { useCallback, useLayoutEffect, useState, type ReactNode } from 'react'
import { COLOUR_STYLE_ENABLED, ThemeContext, type SceneStyle, type ThemeMode, type ThemeState } from './context'
import { useClientState } from '../lib/hydration'
import { useMode } from '../mode/context'
import { useTools } from '../tools/context'
import { wrapHour } from './timeOfDay'
import { isWeather } from './weather'

/* Sketch mode's scene state: the tone, the scene and the weather.

   - The tone is the site's (mode/ModeProvider: the dock's sun and moon, the
     same in every mode). Light shows the day scene, dark the night scene:
     the tone is the only thing that picks the scene.
   - t is only where the sun or the moon sits: a fixed morning sun by day
     and a late moon by night, unless someone drags it (manual).
   - Weather (clear, monsoon, haze) is the header's tool (tools/), one choice
     for every mode and both tones.
   The style persists in localStorage (if it's there).
   Text over the sky uses --sky-ink, one fixed value per theme (index.css). */

/** The hour each scene is drawn at: a morning sun, a late moon. */
const SCENE_HOUR = { day: 10.5, night: 1 }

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

/* In development, ?t=18.75 pins the sun or moon, ?wx=monsoon forces a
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
    t: t !== undefined && Number.isFinite(t) ? wrapHour(t) : undefined,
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

  const { tone, setTone } = useMode()
  const tools = useTools()
  const resolved = tone
  const night = resolved === 'dark'
  // Where the sun or moon sits when nobody has moved it.
  const t = manualT ?? (night ? SCENE_HOUR.night : SCENE_HOUR.day)
  // Development only; the whole override is compiled out of production.
  const forced = import.meta.env.DEV ? dev.forceWeather : undefined
  const weather = forced ?? tools.weather
  // The theme onto <html>: everything else reads tokens. A layout
  // effect, so a switch inside a view transition lands in the same frame
  // as the scene it goes with (theme/transition.ts).
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = resolved
    document.documentElement.dataset.style = saved.style
  }, [resolved, saved.style])

  // The tone is the site's; 'auto' (the dev scene preview) means light.
  const setMode = useCallback((mode: ThemeMode) => void setTone(mode === 'dark' ? 'dark' : 'light'), [setTone])

  const setStyle = useCallback((style: SceneStyle) => {
    setSaved((s) => {
      const next = { ...s, style }
      save(next)
      return next
    })
  }, [setSaved])

  const setWeather = tools.setWeather

  const setHour = useCallback((h: number) => setManualT(wrapHour(h)), [])

  const value: ThemeState = {
    t,
    manual: manualT !== null,
    setHour,
    mode: tone,
    setMode,
    resolved,
    night,
    weather,
    setWeather,
    style: saved.style,
    setStyle,
  }

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
