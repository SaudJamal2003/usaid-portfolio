import { contrast, over, parseHex, toHex, type RGB } from './color'
import type { Palette } from './timeOfDay'
import { WEATHER_OVERLAYS, type Weather } from './weather'

/* The headline sits on the sky, and the sky changes all day. This picks the
   colour for the text over it, so it stays at 4.5:1 or better.

   The text area spans the upper part of the band, from its top down to about
   85% of the way to the rooftop line. The sky there is sky-top (the dawn and
   dusk glow is kept to the right), with the current weather's tint on top. We sample that at several heights
   and keep, for each candidate colour, its worst contrast. The candidate
   with the best worst case wins. Phase 3's screenshots re-check the real
   pixels. */

/* s = 0 is the top of the band, 1 the rooftop line (77% down the band). The
   headline reaches about s = 0.85 at its lowest; sample a little past it. */
const TEXT_ZONE = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]
/* sky.svg is sky-top everywhere, with the horizon colour as a glow centred
   low on the right (1360, 560; 700 x 430 scene units). The headline's sky
   (left of x 660, above y 400) lies outside the glow's reach, so behind the
   text the sky is sky-top alone; only the weather tints change it. */
const skyAt = (p: Palette, s: number): RGB => {
  void s
  return p['sky-top']
}

/* In order of preference. The soft inks are the site's own; pure black and
   white are the fallbacks for the minutes when the sky passes through a mid
   tone (dawn and dusk blends), where only they still reach 4.5:1. */
const INKS = ['#1a1a1a', '#f6f2ea', '#000000', '#ffffff']
/* Accent shades for the rotating word: deep on light skies, pale on dark. */
const ACCENTS = ['#6a2a0c', '#ffc4a6', '#b4501f']
/* Prefer the first candidate that clears 4.5 with a little room. */
const COMFORT = 4.7

function backgrounds(p: Palette, weather: Weather): RGB[] {
  // No stylesheet while pre-rendering at build time; the result is unused.
  const style = import.meta.env.SSR ? null : getComputedStyle(document.documentElement)
  const overlays = (WEATHER_OVERLAYS[weather] ?? []).map((o) => ({
    rgb: parseHex(style?.getPropertyValue(o.color) ?? '') ?? ([128, 128, 128] as RGB),
    alpha: o.alpha,
  }))
  return TEXT_ZONE.map((s) => overlays.reduce((bg, o) => over(o.rgb, o.alpha(s), bg), skyAt(p, s)))
}

/* Rendering lands within about 1% luminance of this model (measured), so
   each background is also tried a shade lighter and darker; a candidate
   must clear all three. */
const nudge = (bg: RGB, k: number): RGB => over(k > 0 ? [255, 255, 255] : [0, 0, 0], Math.abs(k), bg)

function best(candidates: string[], bgs: RGB[]) {
  let winner = { color: '', worst: 0 }
  const tried = bgs.flatMap((bg) => [bg, nudge(bg, 0.012), nudge(bg, -0.012)])
  for (const color of candidates) {
    const rgb = parseHex(color)!
    const worst = Math.min(...tried.map((bg) => contrast(rgb, bg)))
    if (worst >= COMFORT) return { color, worst }
    if (worst > winner.worst) winner = { color, worst }
  }
  return winner
}

export type SkyInk = {
  ink: string
  /** The rotating word's colour. When no accent shade reaches 4.5:1 on this
      sky, it is the ink colour and `accentUnderline` marks the word instead. */
  accent: string
  accentUnderline: boolean
  inkContrast: number
  accentContrast: number
  avgBackground: string
}

const MIN = 4.5

export function skyInk(p: Palette, weather: Weather): SkyInk {
  const bgs = backgrounds(p, weather)
  const ink = best(INKS, bgs)
  const accent = best(ACCENTS, bgs)
  const avg = bgs.reduce((acc, c) => acc.map((v, i) => v + c[i] / bgs.length) as RGB, [0, 0, 0] as RGB)
  const accentPasses = accent.worst >= MIN
  return {
    ink: ink.color,
    accent: accentPasses ? accent.color : ink.color,
    accentUnderline: !accentPasses,
    inkContrast: ink.worst,
    accentContrast: accentPasses ? accent.worst : ink.worst,
    avgBackground: toHex(avg),
  }
}
