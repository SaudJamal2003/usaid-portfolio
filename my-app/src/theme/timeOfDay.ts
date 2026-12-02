import { mix, parseHex, toHex, type RGB } from './color'

/* Everything in the scene follows one number, t: hours from 0 to 24 in the
   visitor's local time. The five palettes are tokens in index.css
   (--tod-<name>-<role>); this file reads them and blends between keyframes. */

export const PALETTE_NAMES = ['dawn', 'day', 'golden', 'dusk', 'night'] as const
export type PaletteName = (typeof PALETTE_NAMES)[number]

export const ROLES = ['sky-top', 'sky-horizon', 'sun', 'sea', 'skyline', 'roof-far', 'roof-near', 'props', 'window'] as const
export type Role = (typeof ROLES)[number]

export type Palette = Record<Role, RGB> & { windowAlpha: number }

/* Keyframes: [hour, palette]. Holds (two keyframes, same palette) keep the
   middle of the day and the night steady, so only the edges blend. */
const KEYFRAMES: [number, PaletteName][] = [
  [0, 'night'],
  [4.5, 'night'],
  [6, 'dawn'],
  [8.5, 'day'],
  [15.5, 'day'],
  [17.25, 'golden'],
  [18.75, 'dusk'],
  [20.25, 'night'],
  [24, 'night'],
]

/** A named time for each palette, used by tests and the reset preview. */
export const PALETTE_HOURS: Record<PaletteName, number> = {
  dawn: 6,
  day: 12,
  golden: 17.25,
  dusk: 18.75,
  night: 22,
}

/** Night for the scene, the weather choices and the automatic theme. */
export function isNight(t: number) {
  return t >= 19.75 || t < 5.5
}

export function liveHour(now = new Date()) {
  return now.getHours() + now.getMinutes() / 60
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

let cache: Record<PaletteName, Palette> | null = null

/** Read the palette tokens once from the stylesheet. */
export function readPalettes(): Record<PaletteName, Palette> {
  if (cache) return cache
  const style = getComputedStyle(document.documentElement)
  const fallback: RGB = [128, 128, 128]
  const out = {} as Record<PaletteName, Palette>
  for (const name of PALETTE_NAMES) {
    const palette = {} as Palette
    for (const role of ROLES) {
      palette[role] = parseHex(style.getPropertyValue(`--tod-${name}-${role}`)) ?? fallback
    }
    // "transparent" in the token means no lit windows at that time.
    palette.windowAlpha = parseHex(style.getPropertyValue(`--tod-${name}-window`)) ? 1 : 0
    out[name] = palette
  }
  cache = out
  return out
}

/** The blended palette at hour t. */
export function paletteAt(t: number): Palette {
  const palettes = readPalettes()
  const h = wrapHour(t)
  let i = 0
  while (i < KEYFRAMES.length - 2 && KEYFRAMES[i + 1][0] <= h) i++
  const [h0, n0] = KEYFRAMES[i]
  const [h1, n1] = KEYFRAMES[i + 1]
  const k = h1 === h0 ? 0 : (h - h0) / (h1 - h0)
  const a = palettes[n0]
  const b = palettes[n1]
  const out = {} as Palette
  for (const role of ROLES) out[role] = mix(a[role], b[role], k)
  // Lit windows fade in through dusk, out through dawn.
  out.windowAlpha = a.windowAlpha + (b.windowAlpha - a.windowAlpha) * k
  return out
}

/** CSS custom properties for a palette, applied on the scene root. */
export function paletteVars(p: Palette): Record<string, string> {
  const vars: Record<string, string> = {}
  for (const role of ROLES) vars[`--scene-${role}`] = toHex(p[role])
  vars['--scene-window-alpha'] = p.windowAlpha.toFixed(3)
  return vars
}

/* Where the sun or moon sits for hour t, in scene units (viewBox 1600 x 560).
   It travels a track on the right half of the sky only, so it never passes
   behind the headline: midnight at the left end, noon in the middle of the
   track, the next midnight at the right end. */
export const BODY_TRACK = { x0: 900, x1: 1540, horizon: 400, zenith: 70 }

export function bodyPosition(t: number) {
  const h = wrapHour(t)
  const x = BODY_TRACK.x0 + (BODY_TRACK.x1 - BODY_TRACK.x0) * (h / 24)
  // Altitude: the sun peaks at noon, the moon at midnight.
  const night = isNight(h)
  const phase = night ? (h >= 18 ? h - 18 : h + 6) : h - 6
  const altitude = Math.max(0, Math.sin((Math.PI * Math.min(12, Math.max(0, phase))) / 12))
  const y = BODY_TRACK.horizon - (BODY_TRACK.horizon - BODY_TRACK.zenith) * altitude
  return { x, y, night }
}

/** Inverse of the track's x: a scene x back to an hour. */
export function hourAtX(x: number) {
  const k = (x - BODY_TRACK.x0) / (BODY_TRACK.x1 - BODY_TRACK.x0)
  return wrapHour(Math.min(1, Math.max(0, k)) * 24)
}
