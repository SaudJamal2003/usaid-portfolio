import { createContext, useContext } from 'react'
import type { Weather } from './weather'

export type ThemeMode = 'auto' | 'light' | 'dark'

/** The hero art: the engraving's lines alone, or with watercolour washes. */
export type SceneStyle = 'ink' | 'colour'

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
