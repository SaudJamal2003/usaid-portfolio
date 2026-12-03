/* Renders public/og-image.png (1200 x 630), the picture link previews show.

   It is drawn from the site itself: the rooftop scene's own layer files at
   the daytime palette (the tokens in src/index.css), with the name set on
   the calm sky, the way the hero sets its headline. Change the scene or the
   tokens and run this again:

     node scripts/og-image.mjs

   Needs Playwright's Chromium (npx playwright install chromium) and a
   network connection for the site's Google fonts. */

import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const layers = join(root, 'src/scene/layers')
const css = await readFile(join(root, 'src/index.css'), 'utf8')

// The daytime palette, read from the tokens so the image follows them.
const token = (name) => {
  const match = css.match(new RegExp(`--${name}:\\s*([^;]+);`))
  if (!match) throw new Error(`token --${name} not found in src/index.css`)
  return match[1].trim()
}
const day = (role) => token(`tod-day-${role}`)

const LAYERS = [
  ['sky', 'sky-top'],
  ['sea', 'sea'],
  ['skyline-clifton', 'skyline'],
  ['rooftops-far', 'roof-far'],
  ['rooftops-near', 'roof-near'],
  ['props-water-tank', 'props'],
  ['props-stair-door', 'props'],
  ['props-dish-tv', 'props'],
  ['props-chai', 'props'],
  ['props-washing-line', 'props'],
  ['props-crows-wire', 'props'],
  ['props-kite', 'props'],
  // The rickshaw is left out: at this crop it would be cut by the edge.
]
const layerHtml = (
  await Promise.all(
    LAYERS.map(async ([file, role]) => {
      const svg = await readFile(join(layers, `${file}.svg`), 'utf8')
      return `<div class="layer" style="color: var(--scene-${role})">${svg}</div>`
    }),
  )
).join('\n')
const sun = await readFile(join(layers, 'sun.svg'), 'utf8')

const vars = ['sky-top', 'sky-horizon', 'sun', 'sea', 'skyline', 'roof-far', 'roof-near', 'props']
  .map((role) => `--scene-${role}: ${day(role)};`)
  .join(' ')

const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500&family=Inter+Tight:wght@400;500&display=block" rel="stylesheet">
<style>
  html, body { margin: 0; }
  .card {
    position: relative; width: 1200px; height: 630px; overflow: hidden;
    ${vars} --scene-window: transparent; --scene-window-alpha: 0;
    --accent: ${token('accent')};
    background: var(--scene-sky-top);
  }
  .layer { position: absolute; inset: 0; }
  .layer > svg { display: block; width: 100%; height: 100%; }
  #fairy-lights { display: none; }
  /* The sun near noon, on its track right of the text (scene units 1180, 96
     at this crop). */
  .sun { position: absolute; left: 960px; top: 64px; width: 84px; height: 84px; color: var(--scene-sun); }
  .sun svg { width: 100%; height: 100%; }
  .text { position: absolute; left: 72px; top: 76px; color: #1a1a1a; }
  h1 {
    margin: 0; font-family: "Inter Tight", sans-serif; font-weight: 400;
    font-size: 104px; line-height: 1.02; letter-spacing: -0.045em;
  }
  p {
    margin: 20px 0 0; font-family: "Figtree", sans-serif; font-weight: 500;
    font-size: 40px; line-height: 1.2; letter-spacing: -0.01em; color: #2b2b2b;
  }
</style>
</head>
<body>
  <div class="card">
    ${layerHtml}
    <div class="sun">${sun}</div>
    <div class="text">
      <h1>Usaid Ahmed</h1>
      <p>Product Designer</p>
    </div>
  </div>
</body>
</html>`

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.setContent(html, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  const families = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family))
  if (!families.some((f) => f.includes('Inter Tight'))) throw new Error('Inter Tight did not load; check the network')
  const png = await page.locator('.card').screenshot({ type: 'png' })
  await writeFile(join(root, 'public/og-image.png'), png)
  console.log(`og-image: public/og-image.png (${Math.round(png.length / 1024)} KB)`)
} finally {
  await browser.close()
}
