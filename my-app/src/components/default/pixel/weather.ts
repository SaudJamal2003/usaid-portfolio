import type { Weather } from '../../../theme/weather'
import { COLS, ROWS, type Grid } from './scenes'

/* The weather over the pixel scenes, drawn in cells (the engraving draws
   the same three in ink). Applied to a finished frame, in place:

   - clear: nothing;
   - monsoon: the scene a little dimmer and greyer, with rain streaks, three
     cells long and slanted, falling a few cells each step;
   - haze: a pale veil, thickest at the top and thinning toward the ground,
     dithered in steps so it reads as cells, drifting slowly.

   The colours are artwork, like the scenes' own. */

const DIM = { day: 0xa3acbd, night: 0x141a2b }
const RAIN = { day: 0x7f8aa3, night: 0x9aa8d4 }
const HAZE = { day: 0xf2ece4, night: 0x4a5072 }
const STREAKS = 260

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)

function hash(x: number, y: number, seed: number) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

function mix(a: number, b: number, t: number) {
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t)
  return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}

/** Draw `weather` over `grid` at step `step` (the band's frame count). */
export function weatherOver(grid: Grid, weather: Weather, night: boolean, step: number) {
  if (weather === 'clear') return
  if (weather === 'monsoon') {
    const dim = night ? DIM.night : DIM.day
    const rain = night ? RAIN.night : RAIN.day
    for (let i = 0; i < grid.length; i++) if (grid[i] >= 0) grid[i] = mix(grid[i], dim, 0.2)
    const span = ROWS + 6
    for (let k = 0; k < STREAKS; k++) {
      const x0 = (((hash(k, 1, 91) * COLS - step * 1.5) % COLS) + COLS) % COLS
      const y0 = ((hash(k, 2, 91) * span + step * 3) % span) - 3
      for (let s = 0; s < 3; s++) {
        const x = Math.round(x0 - s * 0.5)
        const y = Math.round(y0 + s)
        if (x < 0 || x >= COLS || y < 0 || y >= ROWS) continue
        const i = y * COLS + x
        if (grid[i] >= 0) grid[i] = mix(grid[i], rain, 0.55)
      }
    }
    return
  }
  // Haze.
  const haze = night ? HAZE.night : HAZE.day
  for (let y = 0; y < ROWS; y++) {
    const depth = 0.14 + 0.5 * (1 - y / ROWS) ** 1.3
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x
      if (grid[i] < 0) continue
      const drift = 0.08 * Math.sin(x * 0.035 + y * 0.22 + step * 0.04)
      const amount = Math.round((depth + drift + (BAYER[(y % 4) * 4 + (x % 4)] - 0.5) * 0.12) * 10) / 10
      if (amount > 0) grid[i] = mix(grid[i], haze, Math.min(0.8, amount))
    }
  }
}
