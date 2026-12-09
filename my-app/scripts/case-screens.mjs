/* The case studies' "All screens" images, and Shukar Hai's compositions.

     node scripts/case-screens.mjs

   Dayframe: from the 2x captures of the prototype running its portfolio
   seed (invented names), in dayframe-captures/ (not committed).
   Shukar Hai (the new page, /work/shukar-hai-new): frames from the
   prototype recording in src/assets/figma, composed on the card's golden
   hour sky, and a copy of the recording that stops before the checkout is
   filled in (the browser's autofill menu shows real email addresses later
   on). Needs ffmpeg. */

import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import sharp from 'sharp'
import { chromium } from 'playwright'
import { sky } from './pixel-sky.mjs'

const LIMIT = 250 * 1024

async function webp(input, file, width) {
  let buf
  for (let q = 85; q >= 55; q -= 5) {
    buf = await sharp(input).resize(width, null, { kernel: 'lanczos3' }).webp({ quality: q, effort: 6, smartSubsample: true }).toBuffer()
    if (buf.length <= LIMIT) break
  }
  if (buf.length > LIMIT) throw new Error(`${file} is over 250 KB`)
  writeFileSync(file, buf)
}

/* ---- Dayframe ------------------------------------------------------------ */

const DAYFRAME = {
  login: 'v5/login',
  'my-sheet': 'v4/a-sheet',
  suggestions: 'v4/b-suggestions-viewport',
  'log-time': 'v5/log-time',
  backfill: 'v4/c-backfill',
  puzzle: 'v4/c-puzzle',
  'my-work': 'v5/my-work',
  projects: 'v5/projects',
  project: 'v5/project',
  team: 'v5/team',
  dashboard: 'v4/d-dashboard',
  'import-upload': 'v4/e-import-upload',
  'import-who': 'v4/e-import-who',
  'import-preview': 'v4/e-import-preview',
  reminders: 'v5/settings-reminders',
  integrations: 'v5/settings-integrations',
}

for (const [name, from] of Object.entries(DAYFRAME)) {
  const input = resolve(`dayframe-captures/${from}.png`)
  await webp(input, resolve(`public/work/dayframe/screen-${name}.webp`), 1440)
  await webp(input, resolve(`public/work/dayframe/screen-${name}-800.webp`), 800)
}
console.log(`dayframe: ${Object.keys(DAYFRAME).length} screens`)

/* ---- Shukar Hai ---------------------------------------------------------- */

const OUT = resolve('public/work/shukar-hai-new')
const VIDEO = resolve('src/assets/figma/shukar-hai-prototype.mp4')
mkdirSync(OUT, { recursive: true })
const work = mkdtempSync(join(tmpdir(), 'shukar-'))

/* Seconds into the recording. The bottom 18px are cut: a link address
   shows there in some frames. */
const FRAMES = { home: 1, offerings: 3, trust: 5, aqeeqah: 25, 'aqeeqah-choose': 27, dawat: 37, 'dawat-order': 39, 'dawat-steps': 43, modal: 66, checkout: 71 }
const frames = {}
for (const [name, at] of Object.entries(FRAMES)) {
  const raw = join(work, `${name}.png`)
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(at), '-i', VIDEO, '-frames:v', '1', raw])
  frames[name] = await sharp(raw).extract({ left: 0, top: 0, width: 1440, height: 698 }).png().toBuffer()
  await webp(frames[name], join(OUT, `screen-${name}.webp`), 1440)
  await webp(frames[name], join(OUT, `screen-${name}-800.webp`), 800)
}

execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', VIDEO, '-t', '76', '-an', '-c:v', 'libx264', '-crf', '28', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(OUT, 'prototype.mp4')])

/* The compositions: screens on the card's own sky, quieter, rounded, with
   the site's soft shadow and no device frames. */
const W = 1600
const css = readFileSync(resolve('src/index.css'), 'utf8')
const shadow = /--shadow-soft:\s*([^;]+);/.exec(css.slice(css.indexOf(':root:not([data-mode="sketch"]) {')))[1].trim()
const url = (buf) => `data:image/png;base64,${buf.toString('base64')}`
const browser = await chromium.launch()

async function compose(name, height, parts) {
  const s = sky({ palette: 'goldenHour', seed: 29, width: W, height, sun: [0.86, 0.2], time: 0.15, clouds: 0.3, quiet: 0.6, dither: 1 })
  const bg = await sharp(s.data, { raw: { width: s.width, height: s.height, channels: 3 } }).png().toBuffer()
  const wins = parts
    .map(([frame, x, y, w]) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;border-radius:24px;overflow:hidden;box-shadow:${shadow}"><img src="${url(frames[frame])}" style="display:block;width:100%"></div>`)
    .join('')
  const page = await browser.newPage({ viewport: { width: W, height } })
  await page.setContent(`<!doctype html><style>html,body{margin:0}#c{position:relative;width:${W}px;height:${height}px;overflow:hidden;background:url(${url(bg)}) 0 0/100% 100%}</style><div id="c">${wins}</div>`, { waitUntil: 'load' })
  const png = await page.locator('#c').screenshot()
  await page.close()
  await webp(png, join(OUT, `${name}.webp`), 1600)
  await webp(png, join(OUT, `${name}-1200.webp`), 1200)
  await webp(png, join(OUT, `${name}-800.webp`), 800)
  console.log(`shukar ${name}: ${Math.round(statSync(join(OUT, `${name}.webp`)).size / 1024)} KB`)
}

// A 1440 x 698 frame shown w wide is w * 0.485 tall.
await compose('services', 1100, [['offerings', 70, 70, 1120], ['dawat', 410, 500, 1120]])
await compose('journeys', 1100, [['aqeeqah-choose', 70, 70, 1120], ['dawat-order', 410, 500, 1120]])
await compose('trust', 1100, [['trust', 70, 70, 1120], ['dawat-steps', 410, 500, 1120]])
await compose('checkout', 1100, [['modal', 70, 70, 1120], ['checkout', 410, 500, 1120]])

await browser.close()
rmSync(work, { recursive: true, force: true })
console.log(`prototype.mp4: ${Math.round(statSync(join(OUT, 'prototype.mp4')).size / 1024)} KB`)
