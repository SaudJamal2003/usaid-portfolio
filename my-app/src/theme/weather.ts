/* The scene's weather: ambience, not an egg. The same three for day and
   night, each drawn in ink over the engraving (EngravingScene's Weather):
   - clear: the print as it is (the default);
   - monsoon: hatched rain lines and denser hatching in the clouds;
   - haze: paper fog over the horizon, so the far buildings fade. */

export type Weather = 'clear' | 'monsoon' | 'haze'

export const WEATHERS = ['clear', 'monsoon', 'haze'] as const

export const WEATHER_LABEL: Record<Weather, string> = {
  clear: 'Clear',
  monsoon: 'Monsoon',
  haze: 'Haze',
}

export function isWeather(value: unknown): value is Weather {
  return typeof value === 'string' && value in WEATHER_LABEL
}
