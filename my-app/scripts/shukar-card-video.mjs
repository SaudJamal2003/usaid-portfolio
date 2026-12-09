/* Shukar Hai's hover video: the card's own composition, with the website
   scrolling slowly inside its large window.

     node scripts/shukar-card-video.mjs

   The scroll is a recording of the real site (SITE), at the layout the
   card's screen was taken at. It opens and closes on that screen
   (src/assets/figma/shukar-prototype.png), so the video starts exactly on
   the still. The full-page exploration in front does not move. Writes
   public/work/shukar-hai/card.webm and card.mp4. */

import { resolve } from 'node:path'
import sharp from 'sharp'
import { chromium } from 'playwright'
import { sky } from './pixel-sky.mjs'
import { dataUrl, ease, paint, recordCard, span, stage, FPS } from './card-video-lib.mjs'

const SITE = 'https://shukar-hai.vercel.app/'
const SECONDS = 7
const H = 1000

/* The same numbers as scripts/card-skies.mjs (SHUKAR and its card). */
const HERO = { crop: { left: 40, top: 38, width: 2300, height: 1080 }, x: 80, y: 140, w: 1040 }
const PAGE = { crop: { left: 30, top: 22, width: 962, height: 934 }, x: 1040, y: 470, w: 500 }
const CALM = [
  [0, 0, 0.3, 0.12],
  [0, 0.8, 0.4, 0.2],
]

const cut = async (input, crop, width) => dataUrl(await sharp(input).extract(crop).resize(width, null, { kernel: 'lanczos3' }).png().toBuffer())

const s = sky({ palette: 'goldenHour', seed: 29, width: 1600, height: H, sun: [0.86, 0.26], time: 0.15, clouds: 0.5, dither: 1, calm: CALM })
const skyPng = await sharp(s.data, { raw: { width: s.width, height: s.height, channels: 3 } }).png().toBuffer()
const still = await cut(resolve('src/assets/figma/shukar-prototype.png'), HERO.crop, HERO.w)
const front = await cut(resolve('src/assets/figma/shukar-explore-2.webp'), PAGE.crop, PAGE.w)

const browser = await chromium.launch()

/* The site, frame by frame: down about a screen and a half, and back. */
const site = await browser.newPage({ viewport: { width: 1920, height: 951 }, deviceScaleFactor: 2376 / 1920 })
await site.goto(SITE, { waitUntil: 'networkidle', timeout: 90000 })
const DEPTH = 1300
for (let y = 0; y <= DEPTH + 951; y += 300) {
  await site.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y)
  await site.waitForTimeout(500)
}
await site.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
await site.waitForTimeout(1500)

const shots = new Map()
async function shot(y) {
  if (!shots.has(y)) {
    await site.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y)
    await site.waitForTimeout(90)
    shots.set(y, await cut(await site.screenshot(), HERO.crop, HERO.w))
  }
  return shots.get(y)
}
const frames = []
for (let i = 0; i < SECONDS * FPS; i++) {
  const t = i / FPS
  const y = Math.round(DEPTH * (ease(span(t, 0.4, 3.8)) - ease(span(t, 4.2, 6.6))))
  frames.push(await shot(y))
}
await site.close()

await recordCard({
  browser,
  height: H,
  seconds: SECONDS,
  out: resolve('public/work/shukar-hai'),
  html: stage(
    H,
    skyPng,
    `<div class="w" style="left:${HERO.x}px;top:${HERO.y}px;width:${HERO.w}px;height:${Math.round((HERO.w * HERO.crop.height) / HERO.crop.width)}px;border-radius:28px"><img id="site"><img id="still" src="${still}"></div>` +
      `<div class="w" style="left:${PAGE.x}px;top:${PAGE.y}px;width:${PAGE.w}px;height:${Math.round((PAGE.w * PAGE.crop.height) / PAGE.crop.width)}px;border-radius:28px"><img src="${front}"></div>`,
  ),
  // The still's screen on top, fading away as the scroll starts and back at the end.
  frame: (page, t) => paint(page, { site: { src: frames[Math.round(t * FPS)] }, still: { opacity: t < 3.5 ? 1 - span(t, 0.15, 0.55) : span(t, 6.5, 6.9) } }),
})
await browser.close()
