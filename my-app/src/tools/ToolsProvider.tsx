import { lazy, Suspense, useCallback, useState, type ReactNode } from 'react'
import { useClientState } from '../lib/hydration'
import { useMode } from '../mode/context'
import { isWeather, type Weather } from '../theme/weather'
import { ToolsContext, type Tool } from './context'
import { useKeyShortcut } from './useKeyShortcut'

/* The header's tools, the same in every mode:

   - Weather: clear, monsoon or haze, one choice for every mode. The pixel scenes draw it in cells (rain streaks, a pale haze),
     the engraving in ink (hatched rain, paper fog).
   - Inspect (I): the page's real layout, read from the live DOM.
   - Critique (C): a marker in the mode's accent over the whole page.
   - Single-key shortcuts: N (light or dark), W (weather), I and C. They can
     be turned off in the header, for speech input and anyone who types by
     accident (WCAG 2.1.4); the choice is saved.

   Inspect and Critique load on first use, not with the page. The weather
   and the shortcuts persist in localStorage (if it is there). */

const WEATHER_KEY = 'usaid:weather'
/** Sketch mode kept its weather here before it was a tool. */
const OLD_WEATHER_KEY = 'usaid:theme'
const SHORTCUTS_KEY = 'usaid:shortcuts'

function loadWeather(): Weather {
  try {
    const saved = localStorage.getItem(WEATHER_KEY)
    if (isWeather(saved)) return saved
    const old = JSON.parse(localStorage.getItem(OLD_WEATHER_KEY) ?? 'null')?.weather
    return isWeather(old) ? old : 'clear'
  } catch {
    return 'clear'
  }
}

function loadShortcuts() {
  try {
    return localStorage.getItem(SHORTCUTS_KEY) !== 'off'
  } catch {
    return true
  }
}

function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* Storage blocked: the choice lasts for this page only. */
  }
}

const InspectMode = lazy(() => import('./InspectMode'))
const CritiqueMode = lazy(() => import('./CritiqueMode'))

/* N, W, I and C. Inside the provider, which useKeyShortcut reads. */
function Shortcuts({ tool, setTool }: { tool: Tool; setTool: (t: Tool) => void }) {
  // N: light or dark (from sketch, the other of light: dark).
  const { tone, setMode } = useMode()
  useKeyShortcut('n', () => void setMode(tone === 'dark' ? 'light' : 'dark'))
  useKeyShortcut('i', () => setTool(tool === 'inspect' ? null : 'inspect'))
  useKeyShortcut('c', () => setTool(tool === 'critique' ? null : 'critique'))
  // W opens (or closes) the weather menu (or the Tools menu), whichever is on screen.
  useKeyShortcut('w', () => {
    const shown = [...document.querySelectorAll<HTMLElement>('[data-dock="weather"]')].find((el) => el.getClientRects().length > 0)
    shown?.click()
  })
  return null
}

export function ToolsProvider({ children }: { children: ReactNode }) {
  const [weather, setWeatherState] = useClientState<Weather>('clear', loadWeather)
  const [shortcuts, setShortcutsState] = useClientState(true, loadShortcuts)
  const [tool, setTool] = useState<Tool>(null)

  const setWeather = useCallback(
    (next: Weather) => {
      setWeatherState(next)
      store(WEATHER_KEY, next)
    },
    [setWeatherState],
  )
  const setShortcuts = useCallback(
    (on: boolean) => {
      setShortcutsState(on)
      store(SHORTCUTS_KEY, on ? 'on' : 'off')
    },
    [setShortcutsState],
  )

  return (
    <ToolsContext.Provider value={{ weather, setWeather, tool, setTool, shortcuts, setShortcuts }}>
      {children}
      <Shortcuts tool={tool} setTool={setTool} />
      <Suspense fallback={null}>
        {tool === 'inspect' && <InspectMode onExit={() => setTool(null)} />}
        {tool === 'critique' && <CritiqueMode onExit={() => setTool(null)} />}
      </Suspense>
    </ToolsContext.Provider>
  )
}
