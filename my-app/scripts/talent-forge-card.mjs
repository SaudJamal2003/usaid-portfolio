/* Talent Forge's home card: three of its screens on the card's sky, and the
   card's hover video, in which the dashboard and the profile scroll slowly
   inside their windows (only the screenshots move; nothing in them is
   animated).

     node scripts/talent-forge-card.mjs [--preview <dir>]

   Reads Usaid's originals from references/talent-forge/ (gitignored; never
   written to) and the card's existing skies, public/work/talent-forge/
   cover.webp (pixel) and sketch.webp (ink). The skies are not regenerated.

   Writes, in public/work/talent-forge/:
     mockups.webp, -1200, -800         the card in the default modes
     mockups-sketch.webp, -1200, -800  the same screens on the ink sky
     card.webm, card.mp4               the hover video (the default modes)
     dashboard.webp, profile.webp, getting-started.webp
                                       web copies for the future case study

   None of these are in a production build until they are approved: see
   TF_MOCKUPS in vite.config.ts. */

import sharp from 'sharp'
import { chromium } from 'playwright'
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { dataUrl, ease, paint, recordCard, span, stage } from './card-video-lib.mjs'

const SRC = resolve('../references/talent-forge')
const OUT = resolve('public/work/talent-forge')
const previewAt = process.argv.indexOf('--preview')
const PREVIEW = previewAt > 0 ? resolve(process.argv[previewAt + 1]) : null

const FILES = {
  dashboard: 'Dashboard_-_After_Progress.png',
  profile: 'View_Profile.png',
  'getting-started': 'Get_started_flow.png',
}
const source = (name) => sharp(join(SRC, FILES[name])).flatten({ background: '#ffffff' })

const W = 1600
const H = 1400
/* Back to front. Scale and offset only. The top-left 30% x 12% (480 x 168)
   and bottom-left 40% x 20% (640 x 280 from the bottom) stay clear. Getting
   Started is cut to its top half (the greeting and the four steps). The
   dashboard and the profile are windows (view: their height) onto taller
   screenshots, so the hover video has something to scroll. */
const WINDOWS = [
  { name: 'getting-started', top: 0.5, x: 540, y: 60, w: 1000 },
  { name: 'dashboard', x: 70, y: 200, w: 1050, view: 760 },
  { name: 'profile', x: 780, y: 806, w: 760, view: 440 },
]
const RADIUS = 28

async function windowImage({ name, top = 1, w }) {
  const { width, height } = await sharp(join(SRC, FILES[name])).metadata()
  const cut = await source(name).extract({ left: 0, top: 0, width, height: Math.round(height * top) }).png().toBuffer()
  // 1:1 with the card at its largest, so the browser does no resampling.
  return sharp(cut).resize(w, null, { kernel: 'lanczos3' }).png().toBuffer()
}

const css = readFileSync(resolve('src/index.css'), 'utf8')
const shadow = /--shadow-soft:\s*([^;]+);/.exec(css.slice(css.indexOf(':root:not([data-mode="sketch"]) {')))[1].trim()
const url = (buf) => `data:image/png;base64,${buf.toString('base64')}`

async function compose(browser, skyFile) {
  const sky = await sharp(join(OUT, skyFile)).png().toBuffer()
  let wins = ''
  for (const p of WINDOWS) {
    wins += `<div style="position:absolute;left:${p.x}px;top:${p.y}px;width:${p.w}px;border-radius:${RADIUS}px;${p.view ? `height:${p.view}px;` : ''}overflow:hidden;box-shadow:${shadow}"><img src="${url(await windowImage(p))}" style="display:block;width:100%"></div>`
  }
  const page = await browser.newPage({ viewport: { width: W, height: H } })
  await page.setContent(
    `<!doctype html><html><head><style>html,body{margin:0}#c{position:relative;width:${W}px;height:${H}px;overflow:hidden;background:url(${url(sky)}) 0 0/100% 100%}</style></head><body><div id="c">${wins}</div></body></html>`,
    { waitUntil: 'load' },
  )
  const png = await page.locator('#c').screenshot()
  await page.close()
  return png
}

async function webp(input, width, file, limit = Infinity) {
  let buf
  let q = 85
  for (; q >= 55; q -= 5) {
    buf = await sharp(input).resize(width, null, { kernel: 'lanczos3' }).webp({ quality: q, effort: 6, smartSubsample: true }).toBuffer()
    if (buf.length <= limit) break
  }
  writeFileSync(join(OUT, file), buf)
  console.log(`${file.padEnd(28)} q${q} ${(statSync(join(OUT, file)).size / 1024).toFixed(1)} KB`)
}

const browser = await chromium.launch()
for (const [skyFile, name] of [
  ['cover.webp', 'mockups'],
  ['sketch.webp', 'mockups-sketch'],
]) {
  const png = await compose(browser, skyFile)
  await webp(png, 1600, `${name}.webp`, 250 * 1024)
  await webp(png, 1200, `${name}-1200.webp`, 250 * 1024)
  await webp(png, 800, `${name}-800.webp`, 250 * 1024)
  if (PREVIEW) {
    mkdirSync(PREVIEW, { recursive: true })
    writeFileSync(join(PREVIEW, `${name}.png`), png)
  }
}
await browser.close()

/* The hover video: the pixel sky and the same windows; each tall screenshot
   scrolls to its end and back. */
{
  const parts = []
  for (const p of WINDOWS) {
    const image = await windowImage(p)
    const { height } = await sharp(image).metadata()
    parts.push({ ...p, image, height })
  }
  const body = parts
    .map((p) => `<div class="w" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.view ?? p.height}px;border-radius:${RADIUS}px"><img id="${p.name}" src="${dataUrl(p.image)}"></div>`)
    .join('')
  const video = await chromium.launch()
  await recordCard({
    browser: video,
    height: H,
    seconds: 7,
    out: OUT,
    html: stage(H, await sharp(join(OUT, 'cover.webp')).png().toBuffer(), body),
    frame: (page, t) => {
      const k = ease(span(t, 0.3, 3.5)) - ease(span(t, 3.9, 6.7))
      return paint(page, Object.fromEntries(parts.filter((p) => p.view).map((p) => [p.name, { y: -Math.round((p.height - p.view) * k * 4) / 4 }])))
    },
  })
  await video.close()
}

for (const name of Object.keys(FILES)) await webp(await source(name).png().toBuffer(), 1600, `${name}.webp`)
