/* Renders public/og-image.png (1200 x 630), the picture link previews show:
   the home page's hero as it stands, in light mode at midday in Karachi,
   down to the headline, without the header. Run it after a build:

     npm run build && node scripts/og-image.mjs

   Needs Playwright's Chromium (npx playwright install chromium). It serves
   dist/ itself, so no server and no network are needed. */

import { createReadStream, existsSync, statSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
if (!existsSync(join(dist, 'index.html'))) throw new Error('No dist/index.html. Run npm run build first.')

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
const server = createServer((request, response) => {
  let file = join(dist, new URL(request.url, 'http://x').pathname)
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!existsSync(file)) return response.writeHead(404).end()
  response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(response)
})
await new Promise((resolve) => server.listen(0, resolve))

const browser = await chromium.launch()
try {
  // 800 x 420 at 1.5x: type large enough to read in a small preview card.
  const context = await browser.newContext({ viewport: { width: 800, height: 420 }, deviceScaleFactor: 1.5, colorScheme: 'light', reducedMotion: 'reduce' })
  const page = await context.newPage()
  await page.clock.setFixedTime(new Date('2026-06-15T12:00:00+05:00'))
  await page.goto(`http://localhost:${server.address().port}/?mode=light`, { waitUntil: 'networkidle' })
  await page.addStyleTag({ content: 'header, div:has(> h1) ~ *, .sketch-hint { visibility: hidden !important; }' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(1500)
  const png = await page.screenshot({ type: 'png' })
  await writeFile(join(root, 'public/og-image.png'), png)
  console.log(`og-image: public/og-image.png (${Math.round(png.length / 1024)} KB)`)
} finally {
  await browser.close()
  server.close()
}
