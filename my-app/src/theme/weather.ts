import { isNight } from './timeOfDay'

export type Weather = 'clear' | 'monsoon' | 'heatwave' | 'fog' | 'starry' | 'storm' | 'chaand-raat'

export const DAY_WEATHER = ['clear', 'monsoon', 'heatwave', 'fog'] as const
export const NIGHT_WEATHER = ['starry', 'storm', 'chaand-raat'] as const

export const WEATHER_LABEL: Record<Weather, string> = {
  clear: 'Clear',
  monsoon: 'Monsoon',
  heatwave: 'Heatwave',
  fog: 'Winter fog',
  starry: 'Starry',
  storm: 'Storm',
  'chaand-raat': 'Chaand raat',
}

/** The weather actually shown: a day choice at night (or the reverse) falls
    back to that period's default, so switching time never shows rain-less
    storm or daytime stars. */
export function effectiveWeather(chosen: { day: Weather; night: Weather }, t: number): Weather {
  return isNight(t) ? chosen.night : chosen.day
}

export function isWeather(value: unknown): value is Weather {
  return typeof value === 'string' && value in WEATHER_LABEL
}

export function periodOf(weather: Weather): 'day' | 'night' {
  return (NIGHT_WEATHER as readonly string[]).includes(weather) ? 'night' : 'day'
}

/* What each weather does to the sky behind the headline, as overlays the
   scene really paints (Scene.tsx uses the same numbers). Particles and storm
   flashes are kept out of the text area altogether, so only these tints
   reach it. `alpha(s)` is the overlay's opacity at height s (0 = top of the
   band, 1 = the rooftop line). */
export type SkyOverlay = { color: string; alpha: (s: number) => number }

export const WEATHER_OVERLAYS: Partial<Record<Weather, SkyOverlay[]>> = {
  monsoon: [{ color: '--weather-overcast', alpha: () => 0.3 }],
  // Even across the headline's sky, thickening only below it (s > 0.92).
  heatwave: [{ color: '--weather-haze', alpha: (s) => 0.1 + 0.1 * Math.min(1, Math.max(0, (s - 0.92) / 0.08)) }],
  // Ground fog: an even 6% across the headline's sky, thick along the roofs.
  fog: [{ color: '--weather-fog-solid', alpha: (s) => 0.06 + 0.54 * Math.min(1, Math.max(0, (s - 0.92) / 0.08)) ** 2 }],
  storm: [{ color: '--weather-storm', alpha: () => 0.4 }],
}
