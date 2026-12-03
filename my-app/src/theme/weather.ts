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

export function isWeather(value: unknown): value is Weather {
  return typeof value === 'string' && value in WEATHER_LABEL
}

export function periodOf(weather: Weather): 'day' | 'night' {
  return (NIGHT_WEATHER as readonly string[]).includes(weather) ? 'night' : 'day'
}
