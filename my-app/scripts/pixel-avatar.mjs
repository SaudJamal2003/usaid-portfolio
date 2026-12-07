/* A photo as a pixel avatar, in the chat's style (home/Avatar.tsx).

     node scripts/pixel-avatar.mjs <photo> --id <id> [--crop left,top,size] [--out public/avatars]

   Crops a square (the centre, unless --crop), shrinks it to 64 x 64,
   turns it to greys and dithers it (4 x 4 ordered dither) to five steps
   between the site's ink and its paper (index.css, the default look's
   --ink and --raised; a transparent ground becomes --raised-strong), then
   scales it up 4x with nearest-neighbour, so the cells stay square:
   public/avatars/<id>.webp, 256 x 256, lossless.

   Every photo goes through this, so they all match. Only photos you are
   allowed to use: nothing is fetched from anywhere. */

import sharp from 'sharp'
import { mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const args = process.argv.slice(2)
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : fallback
}
const input = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
const id = arg('id')
if (!input || !id) {
  console.error('usage: node scripts/pixel-avatar.mjs <photo> --id <id> [--crop left,top,size] [--out public/avatars]')
  process.exit(1)
}
const OUT = resolve(arg('out', 'public/avatars'))
const SIZE = 64
const SCALE = 4
const LEVELS = 5

const css = readFileSync(resolve('src/index.css'), 'utf8')
const block = css.slice(css.indexOf(':root:not([data-mode="sketch"]) {'))
const token = (name) => {
  const v = new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`).exec(block)[1]
  return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16))
}
const INK = token('--ink')
const PAPER = token('--raised')
const GROUND = token('--raised-strong')

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)

let img = sharp(resolve(input))
const meta = await img.metadata()
const crop = arg('crop')
if (crop) {
  const [left, top, size] = crop.split(',').map(Number)
  img = img.extract({ left, top, width: size, height: size })
} else {
  const size = Math.min(meta.width, meta.height)
  img = img.extract({ left: Math.floor((meta.width - size) / 2), top: Math.floor((meta.height - size) / 2), width: size, height: size })
}
const { data } = await sharp(await img.flatten({ background: { r: GROUND[0], g: GROUND[1], b: GROUND[2] } }).png().toBuffer())
  .resize(SIZE, SIZE, { kernel: 'lanczos3' })
  .greyscale()
  .normalise()
  .raw()
  .toBuffer({ resolveWithObject: true })

const out = Buffer.alloc(SIZE * SIZE * 3)
for (let y = 0; y < SIZE; y++)
  for (let x = 0; x < SIZE; x++) {
    // 0 is paper, 1 is ink.
    const dark = 1 - data[y * SIZE + x] / 255
    const p = dark * (LEVELS - 1)
    const i = Math.floor(p)
    const t = Math.min(LEVELS - 1, p - i > BAYER[(y & 3) * 4 + (x & 3)] ? i + 1 : i) / (LEVELS - 1)
    for (let c = 0; c < 3; c++) out[(y * SIZE + x) * 3 + c] = Math.round(PAPER[c] + (INK[c] - PAPER[c]) * t)
  }

mkdirSync(OUT, { recursive: true })
const file = join(OUT, `${id}.webp`)
await sharp(out, { raw: { width: SIZE, height: SIZE, channels: 3 } })
  .resize(SIZE * SCALE, SIZE * SCALE, { kernel: 'nearest' })
  .webp({ lossless: true, effort: 6 })
  .toFile(file)
console.log(`${file}`)
