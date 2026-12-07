/* The footer's window: the hero's seafront, framed, by day and by night.

     node scripts/footer-scene.mjs [--out public/home/footer] [--preview <dir>]

   Draws straight from the hero's own scene code (src/components/default/
   pixel/scenes.ts, the same layers and colours, imported as is) and crops
   it to the window:

     wide    320 x 96 cells (columns 80 to 399), 10:3, for tablets and up
     narrow  144 x 96 cells (columns 168 to 311), 3:2, for phones; the
             scene's `narrow` layout, which moves the moon into the middle

   Night is the hero's night seafront with its full moon cut to a crescent:
   the cells of a second disc, a little up and to the right, are taken from
   the other layout, where that bit of sky has no moon in it. Day is the
   hero's dusk.

   For each variant and crop:

     <variant>-<crop>-<w>.webp         the still, nearest-neighbour scaled
     <variant>-<crop>-motion-<w>.webp  only the cells that differ a few
                                       steps later (stars that blink, the
                                       waves, the glints, the palms), clear
                                       elsewhere; the footer fades it in and
                                       out over the still

   at 800, 1200 and 1600 wide (narrow: 800 and 1200). Plus, for sketch mode
   only (only sketch.css names them):

     ink-<crop>.png   an alpha mask of the scene's outlines (white where the
                      ink goes), coloured in CSS with --ink-line on --bg

   With --preview, also a sheet of all of them at a glance. */

import sharp from 'sharp'
import { mkdirSync, writeFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : fallback
}
const OUT = resolve(arg('out', 'public/home/footer'))
const PREVIEW = arg('preview') && resolve(arg('preview'))

const { scene, COLS, ROWS } = await import(pathToFileURL(resolve('src/components/default/pixel/scenes.ts')).href)

const CROPS = {
  wide: { x: 80, w: 320, widths: [800, 1200, 1600] },
  narrow: { x: 168, w: 144, widths: [800, 1200] },
}
/** Steps between the still and the motion frame: enough for the waves to
    move and a handful of stars to swap. */
const LATER = 6

/** The moon in the hero (scenes.ts, seafront): row 18 of the scene, 32 rows
    of extra sky above it; column C + 64, or C + 18 in the narrow layout. */
const MOON = { y: 18 + 32, wide: 240 + 64, narrow: 240 + 18 }

function grid(night, narrow, t) {
  return Int32Array.from(scene('seafront', night, narrow).frame(t))
}

/** The night grid with its moon cut to a crescent. */
function crescent(g, narrow, other) {
  const cx = narrow ? MOON.narrow : MOON.wide
  const cy = MOON.y
  for (let y = cy - 8; y <= cy + 8; y++)
    for (let x = cx - 8; x <= cx + 8; x++) {
      const inMoon = Math.hypot(x - cx, y - cy) <= 7
      const inShadow = Math.hypot(x - (cx + 2.6), y - (cy - 1.6)) <= 5.4
      if (inMoon && inShadow) g[y * COLS + x] = other[y * COLS + x]
    }
  return g
}

function frames(night, narrow) {
  const still = grid(night, narrow, 0)
  const later = grid(night, narrow, LATER)
  if (night) {
    crescent(still, narrow, grid(night, !narrow, 0))
    crescent(later, narrow, grid(night, !narrow, LATER))
  }
  return { still, later }
}

/** Cells of the crop as RGBA, `only` limiting it to cells that differ. */
function rgba(g, crop, only) {
  const data = Buffer.alloc(crop.w * ROWS * 4)
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < crop.w; x++) {
      const i = y * COLS + crop.x + x
      const v = g[i]
      if (v < 0 || (only && only[i] === v)) continue
      const o = (y * crop.w + x) * 4
      data[o] = (v >> 16) & 255
      data[o + 1] = (v >> 8) & 255
      data[o + 2] = v & 255
      data[o + 3] = 255
    }
  return data
}

async function scaled(data, crop, width) {
  const height = Math.round((width * ROWS) / crop.w)
  return sharp(data, { raw: { width: crop.w, height: ROWS, channels: 4 } })
    .resize(width, height, { kernel: 'nearest' })
    .webp({ lossless: true, effort: 6 })
    .toBuffer()
}

/* The ink outline: where a cell's colour steps sharply from its neighbour
   (the sky's dithering stays below the threshold), the brighter of the two
   is inked, so a star is one mark and a silhouette is traced just outside
   its edge. Drawn from the night scene (the crescent, the stars) and the
   day one (the palms, the camel), below; `dark` keeps only edges with a
   dark side. */
function inkMask(g, crop, dark = Infinity) {
  const lum = (v) => (v < 0 ? 0 : 0.2126 * ((v >> 16) & 255) + 0.7152 * ((v >> 8) & 255) + 0.0722 * (v & 255))
  const at = (x, y) => lum(g[y * COLS + crop.x + x])
  const ink = new Uint8Array(crop.w * ROWS)
  const pair = (x0, y0, x1, y1) => {
    const a = at(x0, y0)
    const b = at(x1, y1)
    if (Math.abs(a - b) <= 26 || Math.min(a, b) >= dark) return
    if (a > b) ink[y0 * crop.w + x0] = 1
    else ink[y1 * crop.w + x1] = 1
  }
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < crop.w; x++) {
      if (x + 1 < crop.w) pair(x, y, x + 1, y)
      if (y + 1 < ROWS) pair(x, y, x, y + 1)
    }
  return ink
}

async function inkPng(ink, crop, width) {
  const k = width / crop.w
  const height = Math.round(ROWS * k)
  // Each ink cell as a slightly smaller square, so the drawing reads as
  // marks on paper rather than as filled pixels.
  const rects = []
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < crop.w; x++)
      if (ink[y * crop.w + x]) rects.push(`M${(x * k + k * 0.12).toFixed(1)} ${(y * k + k * 0.12).toFixed(1)}h${(k * 0.76).toFixed(1)}v${(k * 0.76).toFixed(1)}h-${(k * 0.76).toFixed(1)}z`)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path fill="#fff" d="${rects.join('')}"/></svg>`
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true, colours: 2 }).toBuffer()
}

/* ------------------------------------------------------------- write */

mkdirSync(OUT, { recursive: true })
const written = []
const put = (file, buf) => {
  writeFileSync(join(OUT, file), buf)
  written.push([file, buf.length])
}

for (const [name, crop] of Object.entries(CROPS)) {
  const narrow = name === 'narrow'
  for (const variant of ['day', 'night']) {
    const { still, later } = frames(variant === 'night', narrow)
    const base = rgba(still, crop)
    const motion = rgba(later, crop, still)
    for (const w of crop.widths) {
      put(`${variant}-${name}-${w}.webp`, await scaled(base, crop, w))
      put(`${variant}-${name}-motion-${w}.webp`, await scaled(motion, crop, w))
    }
    if (variant === 'night') {
      // The day's silhouettes too (the palms and the camel stand out against
      // the dusk, not against the night: only edges with a dark side), but
      // not its sun, which sits on
      // the sea under the moon.
      const ink = inkMask(still, crop)
      const day = inkMask(frames(false, narrow).still, crop, 90)
      const sunX = narrow ? MOON.narrow : MOON.wide
      for (let i = 0; i < ink.length; i++) {
        const x = crop.x + (i % crop.w)
        const y = Math.floor(i / crop.w)
        if (day[i] && !(Math.abs(x - sunX) <= 12 && y >= 56 && y <= 74)) ink[i] = 1
      }
      put(`ink-${name}.png`, await inkPng(ink, crop, crop.widths.at(-1)))
    }
  }
}

for (const [file, size] of written) console.log(`${file.padEnd(32)} ${(size / 1024).toFixed(1)} KB`)
const over = written.filter(([, size]) => size > 120 * 1024)
if (over.length) {
  console.error(`over 120 KB: ${over.map(([f]) => f).join(', ')}`)
  process.exitCode = 1
}

if (PREVIEW) {
  mkdirSync(PREVIEW, { recursive: true })
  const tiles = ['day-wide-1600.webp', 'night-wide-1600.webp', 'day-narrow-1200.webp', 'night-narrow-1200.webp']
  for (const t of tiles) await sharp(join(OUT, t)).png().toFile(join(PREVIEW, t.replace('.webp', '.png')))
  for (const c of ['wide', 'narrow']) {
    await sharp(join(OUT, `ink-${c}.png`)).flatten({ background: '#2d4b93' }).png().toFile(join(PREVIEW, `ink-${c}-preview.png`))
  }
  console.log(`previews: ${PREVIEW} (${statSync(PREVIEW).isDirectory() ? 'ok' : ''})`)
}
