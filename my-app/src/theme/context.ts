import { createContext, useContext } from 'react'
import type { SkyInk } from './skyInk'
import type { Palette } from './timeOfDay'
import type { Weather } from './weather'

export type ThemeMode = 'auto' | 'light' | 'dark'

export type ThemeState = {
  t: number
  manual: boolean
  setHour: (t: number) => void
  resetToLive: () => void
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
  resolved: 'light' | 'dark'
  night: boolean
  weather: Weather
  setWeather: (weather: Weather) => void
  palette: Palette
  ink: SkyInk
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
