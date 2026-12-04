import { createContext, useContext } from 'react'
import type { Weather } from './weather'

export type ThemeMode = 'auto' | 'light' | 'dark'

/** The hero art: the engraving's lines alone, or with watercolour washes. */
export type SceneStyle = 'ink' | 'colour'

/** The Colour style is parked: Ink only for now (Usaid, 2026-12-04). The
    toggle is hidden and a saved Colour choice is ignored; the dev-only
    ?style=colour still shows it. Set true to bring the toggle back. */
export const COLOUR_STYLE_ENABLED = false

export type ThemeState = {
  t: number
  manual: boolean
  setHour: (t: number) => void
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
  resolved: 'light' | 'dark'
  night: boolean
  weather: Weather
  setWeather: (weather: Weather) => void
  style: SceneStyle
  setStyle: (style: SceneStyle) => void
}

export const ThemeContext = createContext<ThemeState | null>(null)

export function useTheme() {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('useTheme outside ThemeProvider')
  return value
}

/** For components that may render outside the provider (tests, previews). */
export function useOptionalTheme() {
  return useContext(ThemeContext)
}
