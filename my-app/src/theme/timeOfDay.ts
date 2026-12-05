/* The sun sits at an hour of the day, t, from sunrise (6) to sunset (18):
   sketch mode is one look, paper by day, so there is no night and no moon.
   t only places the sun; dragging it moves t. */

export const SUNRISE = 6
export const SUNSET = 18

/** "6:45 pm" */
export function formatHour(t: number) {
  const total = Math.round(t * 60) % (24 * 60)
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}

/** An hour kept inside the day. */
export function dayHour(t: number) {
  return Math.min(SUNSET, Math.max(SUNRISE, t))
}

/* Where the sun sits for hour t, in scene units. It travels a track in the
   clear sky (engraving/config.ts): sunrise at the left end, noon at the
   top in the middle, sunset at the right end. */
export type BodyTrack = { x0: number; x1: number; horizon: number; zenith: number }

/** The sun's grab area around its centre, in scene units. */
export const BODY_HIT_RADIUS = 54

export function bodyPosition(t: number, track: BodyTrack) {
  const k = (dayHour(t) - SUNRISE) / (SUNSET - SUNRISE)
  const x = track.x0 + (track.x1 - track.x0) * k
  const y = track.horizon - (track.horizon - track.zenith) * Math.sin(Math.PI * k)
  return { x, y }
}

/** Inverse of the track's x: a scene x back to an hour. */
export function hourAtX(x: number, track: BodyTrack) {
  const k = Math.min(1, Math.max(0, (x - track.x0) / (track.x1 - track.x0)))
  return SUNRISE + k * (SUNSET - SUNRISE)
}
