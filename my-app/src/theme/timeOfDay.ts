/* The sun or the moon sits at an hour, t, from 0 to 24. The theme picks
   the scene (light is day, dark is night); t only places the body, and
   dragging it moves t. */

/** Night for the body's altitude: the moon peaks at midnight. */
export function isNight(t: number) {
  return t >= 19.75 || t < 5.5
}

/** "6:45 pm" */
export function formatHour(t: number) {
  const total = Math.round(wrapHour(t) * 60) % (24 * 60)
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}

export function wrapHour(t: number) {
  return ((t % 24) + 24) % 24
}

/* Where the sun or moon sits for hour t, in scene units (viewBox 1600 x 560).
   It travels a track on the right half of the sky only, so it never passes
   behind the headline: midnight at the left end, noon in the middle of the
   track, the next midnight at the right end. */
export type BodyTrack = { x0: number; x1: number; horizon: number; zenith: number }

/* x0 1000: at midnight the moon peaks clear of the kite (x 876 to 928).
   x1 1360: the right edge every desktop and tablet shows. */
export const BODY_TRACK: BodyTrack = { x0: 1000, x1: 1360, horizon: 400, zenith: 70 }

/* Phones see only about x 460 to 1140; the kite moves left there. */
export const BODY_TRACK_COMPACT: BodyTrack = { x0: 660, x1: 1120, horizon: 400, zenith: 70 }

/** The body's grab area around its centre, in scene units. */
export const BODY_HIT_RADIUS = 54

/**
 * The track for a scene drawn at `scale` px per unit, with `top` the scene y
 * at the band's top edge: the peak is lowered, never raised, so the whole
 * grab area stays below the header (`headerPx` plus 8px of air).
 */
export function fitTrack(track: BodyTrack, scale: number, top: number, headerPx: number): BodyTrack {
  const ceiling = top + (headerPx + 8) / scale + BODY_HIT_RADIUS
  return { ...track, zenith: Math.min(track.horizon - 40, Math.max(track.zenith, ceiling)) }
}

export function bodyPosition(t: number, track: BodyTrack = BODY_TRACK) {
  const h = wrapHour(t)
  const x = track.x0 + (track.x1 - track.x0) * (h / 24)
  // Altitude: the sun peaks at noon, the moon at midnight.
  const night = isNight(h)
  const phase = night ? (h >= 18 ? h - 18 : h + 6) : h - 6
  const altitude = Math.max(0, Math.sin((Math.PI * Math.min(12, Math.max(0, phase))) / 12))
  const y = track.horizon - (track.horizon - track.zenith) * altitude
  return { x, y, night }
}

/** Inverse of the track's x: a scene x back to an hour. */
export function hourAtX(x: number, track: BodyTrack = BODY_TRACK) {
  const k = (x - track.x0) / (track.x1 - track.x0)
  return wrapHour(Math.min(1, Math.max(0, k)) * 24)
}
