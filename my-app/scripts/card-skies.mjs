/* The home grid's card images. Pixel mode (the default), for every card
   but Dayframe (its cover and reel come from scripts/dayframe-reel.mjs): a
   pixel sky per project (scripts/pixel-sky.mjs), each its own palette,
   time of day and seed, and for Shukar Hai its site's screens composed on
   its sky. Sketch mode (--sketch), for every card, Dayframe included: the
   same compositions drawn in ink on sketch's paper (sketchSky), with
   Dayframe's and Shukar Hai's screens composed on them as on their pixel
   covers.

     node scripts/card-skies.mjs [--sketch] [--out public/work] [--preview <dir>] [--only <slug>]

   Pixel: writes public/work/<slug>/cover.webp (1600 wide), cover-1200.webp
   and cover-800.webp. Sketch: sketch.webp, sketch-1200.webp and
   sketch-800.webp. Sky-only files stay under 80 KB at 1600 (the quality
   steps down until they do). With --preview, a contact sheet of the skies
   (skies.png) and each card at 1600 as PNG.

   Every card keeps the grid's chip zones calm: the top-left 30% x 12% and
   the bottom-left 40% x 20% of the image get no clouds, no sun, no stars,
   no rain and flat ground, so the chips stay easy to read. */

import sharp from 'sharp'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { SKETCH, sketchSky, sky } from './pixel-sky.mjs'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : fallback
}
const OUT = resolve(arg('out', 'public/work'))
const PREVIEW = arg('preview') && resolve(arg('preview'))
const ONLY = arg('only')
const SKETCH_MODE = process.argv.includes('--sketch')

const CALM = [
  [0, 0, 0.3, 0.12],
  [0, 0.8, 0.4, 0.2],
]

/** Per card: palette, height at 1600 wide, and the sky's settings. */
export const CARDS = [
  { slug: 'oro-patient', palette: 'tealMorning', height: 1500, seed: 5, sun: [0.76], time: 0.42, clouds: 0.5 },
  { slug: 'talent-forge', palette: 'violetDusk', height: 1400, seed: 17, sun: [0.68], time: 0.05, clouds: 0.5 },
  { slug: 'shukar-hai', palette: 'goldenHour', height: 1000, seed: 29, sun: [0.86, 0.26], time: 0.15, clouds: 0.5, screens: true },
  { slug: 'bytecorp', palette: 'monsoon', height: 1000, seed: 41, sun: false, clouds: 1, rain: 0.6 },
  { slug: 'physics-with-talha', palette: 'twilight', height: 1400, seed: 47, sun: [0.78, 0.16], clouds: 0.22, stars: 0.8 },
  { slug: 'cricpr', palette: 'noon', height: 1500, seed: 61, sun: [0.74, 0.14], clouds: 0.12, ground: 0.17 },
  { slug: 'karocar', palette: 'sandHaze', height: 1000, seed: 73, sun: [0.7], time: 0.08, clouds: 0.35 },
]

/* Dayframe's sky, for its sketch cover: the pixel cover's own settings
   (COVER_SKY in scripts/dayframe-reel.mjs, which records the reel when
   imported, so they are repeated here). */
const DAYFRAME = { slug: 'dayframe', palette: 'dawn', height: 1000, seed: 11, sun: [0.86, 0.27], time: 0.15, clouds: 0.55, sketchOnly: true, screens: 'dayframe' }

const W = 1600

function skyOf(card) {
  const { palette, height, seed, sun, time, clouds, rain, stars, ground } = card
  return sky({ palette, seed, width: W, height, sun, time, clouds, rain, stars, ground, dither: 1, calm: CALM })
}

/* Shukar Hai: its site's hero (the shipped design, from the prototype
   recording's frame) large, and a full-page design exploration at the
   bottom right, laid out like the Dayframe cover: rounded corners and the
   site's soft shadow, no device frames, the chip zones left clear. The
   screens are this repo's own images (src/assets/figma). */
const SHUKAR = {
  hero: { file: 'src/assets/figma/shukar-prototype.png', crop: { left: 40, top: 38, width: 2300, height: 1080 }, x: 80, y: 140, w: 1040 },
  page: { file: 'src/assets/figma/shukar-explore-2.webp', crop: { left: 30, top: 22, width: 962, height: 934 }, x: 1040, y: 470, w: 500 },
  radius: 28,
}

/* Dayframe: its pixel cover's two windows (the reel's first frame, kept
   at 3200 x 2000 in dayframe-captures/cover-frame.png, which the reel
   script writes as cover.png), cut out as they are and laid on the sketch
   sky where they sit on the cover: My Sheet at 80, 140 (1040 x 650), the
   dashboard at 860, 392 running off the right and bottom edges, so only
   its top-left corner is round. */
const DAYFRAME_WINDOWS = {
  file: 'dayframe-captures/cover-frame.png',
  scale: 2,
  wins: [
    { x: 80, y: 140, w: 1040, h: 650, radius: '28px' },
    { x: 860, y: 392, w: 740, h: 608, radius: '28px 0 0 0' },
  ],
}

async function windowsOf(card) {
  if (card.screens === 'dayframe') {
    const { file, scale, wins } = DAYFRAME_WINDOWS
    const out = []
    for (const p of wins) {
      const img = await sharp(resolve(file)).extract({ left: p.x * scale, top: p.y * scale, width: p.w * scale, height: p.h * scale }).png().toBuffer()
      out.push({ ...p, img })
    }
    return out
  }
  const out = []
  for (const p of [SHUKAR.hero, SHUKAR.page]) {
    const img = await sharp(resolve(p.file)).extract(p.crop).png().toBuffer()
    out.push({ x: p.x, y: p.y, w: p.w, radius: `${SHUKAR.radius}px`, img })
  }
  return out
}

/** The card's screens on a background (a PNG), rounded, with the site's soft shadow. */
async function compose(card, bgPng, pixelated) {
  const css = readFileSync(resolve('src/index.css'), 'utf8')
  const block = css.slice(css.indexOf(':root:not([data-mode="sketch"]) {'))
  const shadow = /--shadow-soft:\s*([^;]+);/.exec(block)[1].trim()
  const { chromium } = await import('playwright')
  const url = (buf) => `data:image/png;base64,${buf.toString('base64')}`
  const wins = (await windowsOf(card))
    .map((p) => `<div style="position:absolute;left:${p.x}px;top:${p.y}px;width:${p.w}px;${p.h ? `height:${p.h}px;` : ''}border-radius:${p.radius};overflow:hidden;box-shadow:${shadow}"><img src="${url(p.img)}" style="display:block;width:100%"></div>`)
    .join('')
  const html = `<!doctype html><html><head><style>html,body{margin:0}#c{position:relative;width:${W}px;height:${card.height}px;overflow:hidden;background:url(${url(bgPng)}) 0 0/100% 100%;${pixelated ? 'image-rendering:pixelated' : ''}}#c img{image-rendering:auto}</style></head><body><div id="c">${wins}</div></body></html>`
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: W, height: card.height } })
  await page.setContent(html, { waitUntil: 'load' })
  const png = await page.locator('#c').screenshot()
  await browser.close()
  return png
}

/* Sketch skies are one ink on one paper. Rendering antialiases the lines
   into in-between shades; these are snapped to a few even mixes of the
   two (INK_LEVELS), which keeps the paper exactly sketch's --bg and lets
   lossless WebP store the image as a small palette. */
const INK_LEVELS = 5
const PAPER_RGB = [1, 3, 5].map((i) => parseInt(SKETCH.paper.slice(i, i + 2), 16))
const INK_RGB = [1, 3, 5].map((i) => parseInt(SKETCH.ink.slice(i, i + 2), 16))
async function inkLevels(png) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const v = INK_RGB.map((c, i) => c - PAPER_RGB[i])
  const vv = v.reduce((a, b) => a + b * b, 0)
  for (let o = 0; o < data.length; o += 3) {
    let t = ((data[o] - PAPER_RGB[0]) * v[0] + (data[o + 1] - PAPER_RGB[1]) * v[1] + (data[o + 2] - PAPER_RGB[2]) * v[2]) / vv
    t = Math.round(Math.min(1, Math.max(0, t)) * (INK_LEVELS - 1)) / (INK_LEVELS - 1)
    for (let c = 0; c < 3; c++) data[o + c] = Math.round(PAPER_RGB[c] + v[c] * t)
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toBuffer()
}

async function writeSizes(slug, png, skyOnly, sketch = false) {
  const dir = join(OUT, slug)
  mkdirSync(dir, { recursive: true })
  const report = []
  const name = sketch ? 'sketch' : 'cover'
  for (const [file, width] of [
    [`${name}.webp`, 1600],
    [`${name}-1200.webp`, 1200],
    [`${name}-800.webp`, 800],
  ]) {
    // Sky-only: nearest-neighbour keeps the pixel cells crisp, and
    // lossless WebP is smallest where the cells are whole (1600); the
    // budget is 80 KB at every width. Sketch skies are resized smoothly
    // and snapped back to their ink levels. Otherwise lossy,
    // stepping the quality down until it fits.
    const limit = skyOnly ? 80 * 1024 : 250 * 1024
    let resized = sharp(png).resize(width, null, { kernel: skyOnly && !sketch ? 'nearest' : 'lanczos3' })
    if (sketch && skyOnly) resized = sharp(await inkLevels(await resized.png().toBuffer()))
    let buf = skyOnly ? await resized.clone().webp({ lossless: true, effort: 6 }).toBuffer() : null
    let how = 'lossless'
    if (!buf || buf.length > limit) {
      for (let q = 85; q >= 40; q -= 5) {
        buf = await resized.clone().webp({ quality: q, effort: 6, smartSubsample: true }).toBuffer()
        how = `q${q}`
        if (buf.length <= limit) break
      }
    }
    writeFileSync(join(dir, file), buf)
    const size = buf.length
    report.push(`${file} ${how} ${Math.round(size / 1024)} KB`)
  }
  console.log(`${slug}: ${report.join(', ')}`)
}

const tiles = []
for (const card of SKETCH_MODE ? [DAYFRAME, ...CARDS] : CARDS) {
  if (ONLY && card.slug !== ONLY) continue
  let skyPng
  if (SKETCH_MODE) {
    const { palette, height, seed, sun, time, clouds, rain, stars, ground } = card
    skyPng = await inkLevels(await sharp(Buffer.from(sketchSky({ palette, seed, width: W, height, sun, time, clouds, rain, stars, ground, calm: CALM }))).png().toBuffer())
  } else {
    const s = skyOf(card)
    skyPng = await sharp(s.data, { raw: { width: s.width, height: s.height, channels: 3 } }).png().toBuffer()
  }
  const png = card.screens ? await compose(card, skyPng, !SKETCH_MODE) : skyPng
  await writeSizes(card.slug, png, !card.screens, SKETCH_MODE)
  if (PREVIEW) {
    mkdirSync(PREVIEW, { recursive: true })
    writeFileSync(join(PREVIEW, `${card.slug}.png`), png)
    if (card.screens) writeFileSync(join(PREVIEW, `${card.slug}-sky.png`), skyPng)
    tiles.push({ card, png: skyPng })
  }
}

if (PREVIEW && tiles.length) {
  // The contact sheet: each sky at 400 wide, its calm zones outlined.
  const TW = 400
  const GAP = 24
  const LABEL = 30
  const cells = []
  for (const { card, png } of tiles) {
    const h = Math.round((card.height * TW) / W)
    const zones = CALM.map(([x, y, w, zh]) => `<rect x="${x * TW + 1}" y="${y * h + 1}" width="${w * TW - 2}" height="${zh * h - 2}" fill="none" stroke="black" stroke-dasharray="4 3" stroke-opacity="0.45"/>`).join('')
    const overlay = Buffer.from(`<svg width="${TW}" height="${h}" xmlns="http://www.w3.org/2000/svg">${zones}</svg>`)
    const label = Buffer.from(`<svg width="${TW}" height="${LABEL}" xmlns="http://www.w3.org/2000/svg"><text x="0" y="20" font-family="sans-serif" font-size="15">${card.slug} · ${card.palette} · ${card.height}</text></svg>`)
    const img = await sharp(png).resize(TW, h, { kernel: SKETCH_MODE ? 'lanczos3' : 'nearest' }).composite([{ input: overlay }]).png().toBuffer()
    cells.push({ img, label, h })
  }
  const cols = 4
  const rows = Math.ceil(cells.length / cols)
  const rowH = []
  for (let r = 0; r < rows; r++) rowH.push(Math.max(...cells.slice(r * cols, r * cols + cols).map((c) => c.h)) + LABEL)
  const parts = []
  cells.forEach((c, i) => {
    const r = Math.floor(i / cols)
    const left = GAP + (i % cols) * (TW + GAP)
    const top = GAP + rowH.slice(0, r).reduce((a, b) => a + b + GAP, 0)
    parts.push({ input: c.label, left, top }, { input: c.img, left, top: top + LABEL })
  })
  await sharp({ create: { width: GAP + cols * (TW + GAP), height: GAP + rowH.reduce((a, b) => a + b + GAP, 0), channels: 3, background: { r: 255, g: 255, b: 255 } } })
    .composite(parts)
    .png()
    .toFile(join(PREVIEW, 'skies.png'))
  console.log(`contact sheet: ${join(PREVIEW, 'skies.png')}`)
}
