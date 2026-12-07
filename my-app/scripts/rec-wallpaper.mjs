/* The Recommendations panel's backdrop: a chat-wallpaper pattern.

     node scripts/rec-wallpaper.mjs [--out public/home/recommendations] [--preview <dir>]

   Writes two seamless tiles, each an alpha mask (white where the doodles
   are, clear elsewhere), so the colours come from tokens in CSS
   (index.css .rec-wallpaper; sketch.css for sketch mode) and one tile
   serves light and dark:

     doodles.png      pixel doodles (stars, speech bubbles, hearts, small
                      clouds, dots), 64 x 64 cells drawn 3 px each: 192 px
     doodles-ink.png  the same motifs drawn by hand in ink strokes, 240 px,
                      for sketch mode (only sketch.css names it)

   With --preview, also the two other options for the contact sheet (not
   shipped): option 2, a pixel dusk skyline with a few lit windows;
   option 3, a plain warm paper tone with fine grain. 1056 x 640 PNGs. */

import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { S, sky } from './pixel-sky.mjs'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : fallback
}
const OUT = resolve(arg('out', 'public/home/recommendations'))
const PREVIEW = arg('preview') && resolve(arg('preview'))

/* --------------------------------------------------------- the motifs */

/* Each motif as rows of cells ('#' on). Small, so the pattern stays quiet. */
const MOTIFS = {
  star: ['..#..', '..#..', '#####', '..#..', '..#..'],
  spark: ['.#.', '###', '.#.'],
  bubble: ['.#####.', '#.....#', '#.#.#.#', '#.....#', '.#####.', '.#.....', '#......'],
  heart: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
  cloud: ['...###...', '.##...##.', '#.......#', '#########'],
  dot: ['#'],
}

/* Where they go in the 64 x 64 tile: hand placed, so the spacing is even
   and nothing touches the tile's edges (it repeats seamlessly). */
const PLACES = [
  ['bubble', 4, 5],
  ['star', 24, 3],
  ['heart', 44, 6],
  ['dot', 58, 4],
  ['cloud', 12, 22],
  ['spark', 34, 19],
  ['bubble', 49, 24],
  ['dot', 4, 34],
  ['heart', 6, 44],
  ['star', 23, 39],
  ['cloud', 36, 42],
  ['spark', 56, 41],
  ['dot', 20, 56],
  ['spark', 44, 56],
  ['star', 54, 52],
  ['dot', 30, 29],
]

const CELLS = 64
const PX = 3

async function pixelTile() {
  const size = CELLS * PX
  const data = Buffer.alloc(size * size * 4)
  for (const [name, cx, cy] of PLACES) {
    MOTIFS[name].forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch !== '#') return
        for (let dy = 0; dy < PX; dy++)
          for (let dx = 0; dx < PX; dx++) {
            const o = (((cy + y) * PX + dy) * size + (cx + x) * PX + dx) * 4
            data[o] = data[o + 1] = data[o + 2] = data[o + 3] = 255
          }
      }),
    )
  }
  return sharp(data, { raw: { width: size, height: size, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer()
}

/* The ink tile: the same motifs as hand-drawn strokes (slight wobble, a
   seeded hand), on the same layout scaled to 240 px. */
function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

async function inkTile() {
  const size = 240
  const k = size / CELLS
  const r = rng(7)
  const j = (v) => (v + (r() - 0.5) * 0.9).toFixed(1)
  const shapes = PLACES.map(([name, cx, cy]) => {
    const x = cx * k
    const y = cy * k
    switch (name) {
      case 'star':
        return `<path d="M${j(x + 10)} ${j(y)}L${j(x + 10)} ${j(y + 20)}M${j(x)} ${j(y + 10)}L${j(x + 20)} ${j(y + 10)}M${j(x + 4)} ${j(y + 4)}L${j(x + 16)} ${j(y + 16)}M${j(x + 16)} ${j(y + 4)}L${j(x + 4)} ${j(y + 16)}"/>`
      case 'spark':
        return `<path d="M${j(x + 6)} ${j(y)}L${j(x + 6)} ${j(y + 12)}M${j(x)} ${j(y + 6)}L${j(x + 12)} ${j(y + 6)}"/>`
      case 'bubble':
        return `<path d="M${j(x + 4)} ${j(y + 2)}C${j(x + 14)} ${j(y - 1)} ${j(x + 26)} ${j(y)} ${j(x + 27)} ${j(y + 9)}C${j(x + 28)} ${j(y + 17)} ${j(x + 16)} ${j(y + 19)} ${j(x + 8)} ${j(y + 18)}L${j(x + 1)} ${j(y + 26)}L${j(x + 3)} ${j(y + 16)}C${j(x - 2)} ${j(y + 12)} ${j(x - 1)} ${j(y + 4)} ${j(x + 4)} ${j(y + 2)}Z"/><circle cx="${j(x + 8)}" cy="${j(y + 9)}" r="0.9"/><circle cx="${j(x + 14)}" cy="${j(y + 9)}" r="0.9"/><circle cx="${j(x + 20)}" cy="${j(y + 9)}" r="0.9"/>`
      case 'heart':
        return `<path d="M${j(x + 13)} ${j(y + 24)}C${j(x + 4)} ${j(y + 17)} ${j(x - 1)} ${j(y + 11)} ${j(x + 2)} ${j(y + 5)}C${j(x + 5)} ${j(y)} ${j(x + 11)} ${j(y + 1)} ${j(x + 13)} ${j(y + 6)}C${j(x + 15)} ${j(y + 1)} ${j(x + 21)} ${j(y)} ${j(x + 24)} ${j(y + 5)}C${j(x + 27)} ${j(y + 11)} ${j(x + 22)} ${j(y + 17)} ${j(x + 13)} ${j(y + 24)}Z"/>`
      case 'cloud':
        return `<path d="M${j(x + 2)} ${j(y + 15)}C${j(x - 2)} ${j(y + 9)} ${j(x + 5)} ${j(y + 4)} ${j(x + 10)} ${j(y + 7)}C${j(x + 12)} ${j(y)} ${j(x + 24)} ${j(y)} ${j(x + 26)} ${j(y + 7)}C${j(x + 33)} ${j(y + 6)} ${j(x + 36)} ${j(y + 13)} ${j(x + 33)} ${j(y + 15)}Z"/>`
      default:
        return `<circle cx="${j(x + 2)}" cy="${j(y + 2)}" r="1.4" fill="#fff"/>`
    }
  })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><g fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${shapes.join('')}</g></svg>`
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer()
}

/* ------------------------------------------------ the other options */

const hex = (v) => [(v >> 16) & 255, (v >> 8) & 255, v & 255]

/** Option 2: a violet-dusk pixel sky, quiet, with a skyline of plum blocks
    along the bottom and a few lit windows. */
function duskSkyline(width, height) {
  const cell = 7
  const s = sky({ palette: 'violetDusk', seed: 9, width, height, sun: false, clouds: 0.3, quiet: 0.45, ground: 0.02 })
  const cols = Math.ceil(width / cell)
  const rows = Math.ceil(height / cell)
  const r = rng(3)
  const tops = []
  for (let x = 0; x < cols; ) {
    const w = 4 + Math.floor(r() * 7)
    const h = Math.round(rows * (0.1 + r() * 0.2))
    for (let i = 0; i < w && x + i < cols; i++) tops[x + i] = { top: rows - h, start: x, w }
    x += w
  }
  const body = hex(S.palm)
  const lit = hex(S.lit)
  for (let py = 0; py < height; py++)
    for (let px = 0; px < width; px++) {
      const x = Math.floor(px / cell)
      const y = Math.floor(py / cell)
      const b = tops[x]
      if (!b || y < b.top) continue
      const o = (py * width + px) * 3
      let c = body
      const lx = x - b.start
      const ly = y - b.top
      if (lx % 2 === 1 && ly % 3 === 1 && lx < b.w - 1 && ((x * 31 + y * 17) % 23) === 0) c = lit
      s.data[o] = c[0]
      s.data[o + 1] = c[1]
      s.data[o + 2] = c[2]
    }
  return sharp(s.data, { raw: { width, height, channels: 3 } }).png().toBuffer()
}

/** Option 3: warm paper (the hero scenes' paper) with a fine grain. */
function warmPaper(width, height) {
  const base = hex(S.paperWarm)
  const r = rng(5)
  const data = Buffer.alloc(width * height * 3)
  for (let i = 0; i < width * height; i++) {
    const k = 1 + (r() - 0.5) * 0.05
    for (let c = 0; c < 3; c++) data[i * 3 + c] = Math.min(255, Math.round(base[c] * k))
  }
  return sharp(data, { raw: { width, height, channels: 3 } }).png().toBuffer()
}

/* ------------------------------------------------------------- write */

mkdirSync(OUT, { recursive: true })
const tiles = { 'doodles.png': await pixelTile(), 'doodles-ink.png': await inkTile() }
for (const [file, buf] of Object.entries(tiles)) {
  writeFileSync(join(OUT, file), buf)
  console.log(`${file} ${(buf.length / 1024).toFixed(1)} KB`)
}
if (PREVIEW) {
  mkdirSync(PREVIEW, { recursive: true })
  writeFileSync(join(PREVIEW, 'option-2-dusk-skyline.png'), await duskSkyline(1056, 640))
  writeFileSync(join(PREVIEW, 'option-3-warm-paper.png'), await warmPaper(1056, 640))
  console.log(`options 2 and 3: ${PREVIEW}`)
}
