import type { Weather } from '../theme/weather'

/* The weathers the retired layered scene (src/scene/Scene.tsx and its
   parts, no longer rendered) was written for. Only those files use this, so
   they still compile while they wait for a decision on deleting them. */
export type LegacyWeather = Weather | 'heatwave' | 'fog' | 'starry' | 'storm' | 'chaand-raat'
