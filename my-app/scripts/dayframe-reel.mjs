/* The Dayframe cover reel: the real app, driven by Playwright and recorded
   with recordVideo, on the cover's pixel sky. Re-run it after UI changes.

   Needs the Dayframe prototype's dev server on http://localhost:5180 (in
   the Dayframe project: npx vite --port 5180), ffmpeg on the PATH, and
   this project's Playwright and sharp. Run it from this project's root.

     node scripts/dayframe-reel.mjs [--out public/work/dayframe] [--preview <dir>] [--small-only]

   --small-only records the reel again for the 800-wide files only, with a
   larger caption chip: on a 390px phone the video shows about 328px wide,
   so the chip's text is set at 70px on the 1600px stage to read at 14px or
   more there. It sits in the open sky right of the top-left chip zone.
   The 1600 files and the covers are left as they are.

   --card records the home card's hover video instead: the first two chapters
   only (log a day, "Add all"), no captions, the dashboard sliding back, 7 s
   (card.webm and card.mp4, see card-video-lib.mjs). Nothing else is written.

   Writes to --out:
     reel.webm (VP9) and reel.mp4 (H.264), 1600x1000, 24 fps, about 25 s, no audio
     reel-800.webm and reel-800.mp4, the same at 800 x 500, for small screens
     cover.webp (1600), cover-1200.webp, cover-800.webp: the reel's first
       frame, so the video fades in over the image with no jump
   and with --preview, into that folder: frames.png (a contact sheet of the
   loop at 0, 3, 6, 9, 12, 15, 18, 21 and 23 s), toggle.gif (the switch to
   light and back) and the lossless loop (loop.mkv).

   The stage is an HTML page served from the app's own origin, so the app
   runs in it as it does in a browser: the sky as its background, the app
   in an iframe where the cover has My Sheet (signed in as Usaid, designer),
   and the lead dashboard in a second iframe where the cover has it. The
   dashboard runs on http://[::1]:5180, a second origin, so it keeps its
   own session (lead) while the main window keeps the designer's. Both use
   the portfolio seed (?seed=portfolio, invented names) and the app's dark
   theme (its own stored choice, dayframe.theme).

   Storyboard, about 25 s, looping. The chapters run at the app's own pace
   (its services answer in 150–400 ms, an export takes about a second), so
   the times below are approximate. Each chapter has a caption chip at the
   top centre of the stage, in the site's body font.
     0–3    Log a day in a minute. The dashboard slides away; click the
            empty row, type "Design review", Tab, "1h 30m": the cell shows
            "= 1h 30m"; Enter.
     3–5.5  Pre-fill the day. Open the day's faded suggestions, "Add all";
            the app's toast and the totals update.
     5.5–9  Catch up. Open Backfill (command palette), "Add all" on the
            first day, click away: the day collapses to its summary.
     9–12   The daily puzzle. Open Puzzle, pick the matching swatch: the
            result and the puzzle streak.
     12–17  Proof for leads. Switch to the lead view, open the dashboard
            (its bars grow), Export, "Download .xlsx": "Exporting…".
     17–21  Bring the old sheet along. My Sheet, Import, a workbook laid out
            like the team's sheet (the app's own import-demo fixture,
            renamed by the portfolio seed), through to the preview.
     21–23  Light and dark. Toggle the theme to light, hold 1.5 s, back.
     23–25  The dashboard slides back, the cursor and caption fade, and the
            picture dissolves into the first frame, so it loops.

   The cursor is drawn by the stage (a recording shows none) and moves with
   easing in step with Playwright's real mouse. Nothing enters the grid
   card's chip zones (top left 30% x 12%, bottom left 40% x 20%). */

import { chromium } from 'playwright'
import sharp from 'sharp'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { sky } from './pixel-sky.mjs'
import { encodeCard } from './card-video-lib.mjs'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : fallback
}
const OUT = resolve(arg('out', 'public/work/dayframe'))
const PREVIEW = arg('preview') && resolve(arg('preview'))
const SMALL_ONLY = process.argv.includes('--small-only')
const CARD = process.argv.includes('--card')
const CARD_LENGTH = 7
const APP = 'http://localhost:5180'
const DASH_APP = 'http://[::1]:5180'
const W = 1600
const H = 1000
const FPS = 24
const LENGTH = 24
/** The dissolve back into the first frame at the end. */
const DISSOLVE = 1.5

/** The cover's sky (variant 1 of the contact sheet). */
export const COVER_SKY = {
  palette: 'dawn',
  seed: 11,
  sun: [0.86, 0.27],
  time: 0.15,
  clouds: 0.55,
  dither: 1,
  calm: [
    [0, 0.8, 0.4, 0.2],
    [0, 0, 0.3, 0.12],
  ],
  width: W,
  height: H,
}

/* The cover's layout, in the 1600 x 1000 frame. The main window is the
   app's 1440 x 900 window; the dashboard is its window from x 280 (past
   the sidebar). */
const SHEET = { x: 80, y: 140, scale: 1040 / 1440 }
const DASH = { x: 860, y: 392, w: 880, scale: 880 / 1160, skip: 280 }
const RADIUS = 28
/** Where the cursor rests at the start and end of the loop. */
const REST = [760, 600]

/* The caption chip takes the site's own tokens (light site mode) and body
   font, so it reads as the portfolio's, not the app's. */
const css = readFileSync(resolve('src/index.css'), 'utf8')
const siteBlock = css.slice(css.indexOf(':root:not([data-mode="sketch"]) {'))
const token = (name) => new RegExp(`${name}:\\s*([^;]+);`).exec(siteBlock)[1].trim()
const CHIP = { bg: token('--surface'), ink: token('--ink'), shadow: token('--shadow-soft') }
const SHADOW = token('--shadow-soft')
const FIGTREE = readFileSync(resolve('src/assets/fonts/figtree.woff2')).toString('base64')

const CURSOR = `<svg width="22" height="28" viewBox="0 0 22 28" xmlns="http://www.w3.org/2000/svg"><path d="M2 2v20.5l5.2-4.9 3.4 7.8 3.6-1.6-3.4-7.6H18L2 2z" fill="${CHIP.ink}" stroke="${CHIP.bg}" stroke-width="1.6" stroke-linejoin="round"/></svg>`

async function stageHtml() {
  const s = sky(COVER_SKY)
  const png = await sharp(s.data, { raw: { width: s.width, height: s.height, channels: 3 } }).png().toBuffer()
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Figtree;src:url(data:font/woff2;base64,${FIGTREE}) format("woff2");font-weight:400 600}
html,body{margin:0;width:${W}px;height:${H}px;overflow:clip}
#stage{position:fixed;inset:0;overflow:clip}
body{background:url(data:image/png;base64,${png.toString('base64')}) 0 0/${W}px ${H}px;image-rendering:pixelated;position:relative}
.win{position:absolute;overflow:hidden;border-radius:${RADIUS}px;box-shadow:${SHADOW}}
/* A hairline so the dark windows keep their edge against the sky. */
.win::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgb(255 255 255 / 0.14);pointer-events:none}
.win iframe{position:absolute;left:0;top:0;width:1440px;height:900px;border:0;transform-origin:0 0}
#sheet{left:${SHEET.x}px;top:${SHEET.y}px;width:${1440 * SHEET.scale}px;height:${900 * SHEET.scale}px}
#sheet iframe{transform:scale(${SHEET.scale})}
#dash{left:${DASH.x}px;top:${DASH.y}px;width:${DASH.w}px;height:${900 * DASH.scale}px;transition:transform 800ms cubic-bezier(.65,0,.35,1)}
#dash.away{transform:translate(${W - DASH.x + 40}px,${H - DASH.y + 40}px)}
#dash.setup{opacity:0;transition:none;left:0;top:0;width:1440px;height:900px}
#dash.setup iframe{transform:none}
#dash iframe{transform:translate(${-DASH.skip * DASH.scale}px,0) scale(${DASH.scale})}
#cursor{position:absolute;left:0;top:0;z-index:10;pointer-events:none;transform-origin:2px 2px;transition:scale 90ms,opacity 300ms;opacity:0}
#cursor.on{opacity:1}
#cursor.down{scale:.86}
#caption{position:absolute;top:${SMALL_ONLY ? 18 : 52}px;left:${SMALL_ONLY ? 1040 : W / 2}px;translate:-50% 0;z-index:9;font:500 ${SMALL_ONLY ? 70 : 22}px/1 Figtree,sans-serif;color:${CHIP.ink};background:${CHIP.bg};box-shadow:${CHIP.shadow};border-radius:999px;padding:${SMALL_ONLY ? '16px 36px 18px' : '12px 22px 13px'};white-space:nowrap;opacity:0;transition:opacity 260ms ease}
#caption.on{opacity:1}
</style></head><body>
<div id="stage"><div class="win" id="sheet"><iframe src="${APP}/" title="My Sheet"></iframe></div>
<div class="win setup" id="dash"><iframe title="Dashboard"></iframe></div>
<div id="caption"></div>
<div id="cursor">${CURSOR}</div></div>
<script>
const c = document.getElementById('cursor')
const cap = document.getElementById('caption')
let at = [${REST}]
c.style.translate = at[0] + 'px ' + at[1] + 'px'
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
window.glide = (x, y, ms) => new Promise((done) => {
  const from = at, t0 = performance.now()
  const tick = (now) => {
    const k = Math.min(1, (now - t0) / ms), e = ease(k)
    const p = [from[0] + (x - from[0]) * e, from[1] + (y - from[1]) * e]
    c.style.translate = p[0] + 'px ' + p[1] + 'px'
    if (k < 1) requestAnimationFrame(tick); else { at = [x, y]; done() }
  }
  requestAnimationFrame(tick)
})
window.press = (down) => c.classList.toggle('down', down)
window.pointer = (on) => c.classList.toggle('on', on)
window.caption = (text) => {
  if (!text) return cap.classList.remove('on')
  if (!cap.classList.contains('on')) { cap.textContent = text; cap.classList.add('on'); return }
  cap.classList.remove('on')
  setTimeout(() => { cap.textContent = text; cap.classList.add('on') }, 260)
}
</script></body></html>`
}

/** Sign in on an origin with the portfolio seed, as Usaid. */
async function signIn(frame) {
  await frame.getByRole('button', { name: 'Continue with Google' }).click()
  await frame.waitForTimeout(800)
  await frame.getByText('Usaid Ahmed').first().click()
  await frame.waitForLoadState('networkidle')
  await frame.waitForTimeout(2000)
}

function ffmpeg(args) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' })
  if (r.status !== 0) throw new Error('ffmpeg failed')
}

/** Cut the recording from t0, and dissolve its end into the first frame (the
    cover) so the loop has no seam. Returns the lossless loop. */
async function seamless({ work, video, coverPng, offset, length, dissolve }) {
  const first = join(work, 'first.png')
  await sharp(coverPng).resize(W, H, { kernel: 'lanczos3' }).png().toFile(first)
  const cut = join(work, 'cut.mkv')
  ffmpeg(['-ss', offset.toFixed(3), '-i', video, '-t', length.toFixed(3), '-vf', `fps=${FPS},scale=${W}:${H}:flags=lanczos`, '-c:v', 'ffv1', cut])
  const loop = join(work, 'loop.mkv')
  ffmpeg([
    '-i', cut,
    '-loop', '1', '-framerate', String(FPS), '-t', String(dissolve), '-i', first,
    '-filter_complex', `[0:v]format=yuv420p,fps=${FPS},settb=1/${FPS},setpts=PTS-STARTPTS[a];[1:v]format=yuv420p,fps=${FPS},settb=1/${FPS},setpts=PTS-STARTPTS[b];[a][b]xfade=transition=fade:duration=${dissolve}:offset=${(length - dissolve).toFixed(3)},trim=duration=${length.toFixed(3)}[v]`,
    '-map', '[v]', '-c:v', 'ffv1', loop,
  ])
  return loop
}

/** Client-side navigation inside an app frame (no reload). */
const navigate = (frame, path) =>
  frame.evaluate((path) => {
    history.pushState({}, '', path)
    dispatchEvent(new PopStateEvent('popstate'))
  }, path)

async function main() {
  mkdirSync(OUT, { recursive: true })
  const work = mkdtempSync(join(tmpdir(), 'dayframe-reel-'))
  // The stage (localhost) frames the dashboard from [::1]; Chromium's
  // local-network checks would block that loopback-to-loopback frame.
  const browser = await chromium.launch({ args: ['--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights'] })
  const dark = () => {
    if (!sessionStorage.getItem('reel.themed')) {
      localStorage.setItem('dayframe.theme', 'dark')
      sessionStorage.setItem('reel.themed', '1')
    }
  }

  // 1) The main window's state before the reel, as on the cover: today's
  //    standup and team sync confirmed from their suggestions. The import
  //    workbook is built here too, in the app's own page.
  const prep = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  await prep.addInitScript(dark)
  const p = await prep.newPage()
  await p.goto(`${APP}/?seed=portfolio`)
  await p.waitForLoadState('networkidle')
  await signIn(p)
  await p.getByText(/^\+\d+ suggested$/).first().click()
  await p.waitForTimeout(800)
  await p.getByRole('button', { name: 'Add suggestion “Talent Forge Standup”' }).click()
  await p.waitForTimeout(700)
  await p.getByRole('button', { name: 'Add suggestion “Design Team Sync”' }).click()
  await p.waitForTimeout(700)
  await p.getByText('Hide suggestions').click()
  await p.waitForTimeout(500)
  const workbook = join(work, 'team-sheet.xlsx')
  const b64 = await p.evaluate(async () => {
    const XLSX = await import('/node_modules/.vite/deps/xlsx.js')
    const { buildTeamSheetFixture } = await import('/src/test/teamSheetFixture.ts')
    const { portfolioDeep } = await import('/src/data/portfolioSeed.ts')
    const f = portfolioDeep(buildTeamSheetFixture())
    const ws = XLSX.utils.aoa_to_sheet(f.aoa)
    ws['!merges'] = f.merges
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, f.name)
    return XLSX.write(wb, { type: 'base64', bookType: 'xlsx' })
  })
  writeFileSync(workbook, Buffer.from(b64, 'base64'))
  const state = await prep.storageState()
  await prep.close()

  // 2) The stage, recorded at 2x and scaled to 1600 x 1000, so small text
  //    stays crisp.
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(process.env.REEL_DPR ?? 2), storageState: state, acceptDownloads: true, recordVideo: { dir: work, size: { width: W, height: H } } })
  await ctx.addInitScript(dark)
  const page = await ctx.newPage()
  const created = Date.now()
  page.on('pageerror', (e) => console.log('page error:', e.message))
  const html = await stageHtml()
  await page.route(`${APP}/__reel`, (route) => route.fulfill({ contentType: 'text/html', body: html }))
  await page.goto(`${APP}/__reel`)
  const app = page.frameLocator('#sheet iframe')
  await app.getByText('Type a task…').first().waitFor()

  // The dashboard's own session, on the second origin: signed in, switched
  // to the lead role, on the dashboard with its bars drawn, then moved to
  // its place on the cover.
  await page.evaluate((src) => (document.querySelector('#dash iframe').src = src), `${DASH_APP}/?seed=portfolio`)
  await page.waitForTimeout(1500)
  const dash = page.frames().find((f) => f.url().startsWith(DASH_APP))
  if (!dash) throw new Error(`dashboard frame not found: ${page.frames().map((f) => f.url()).join(', ')}`)
  await dash.waitForLoadState('networkidle')
  await signIn(dash)
  await dash.getByRole('button', { name: /Usaid/ }).first().click()
  await dash.waitForTimeout(500)
  await dash.locator('[role^=menuitem]').filter({ hasText: 'Plus team dashboard' }).click()
  await dash.waitForTimeout(1200)
  await navigate(dash, '/dashboard')
  await dash.waitForSelector('[aria-label="Workload per person"] li')
  await page.evaluate(() => document.getElementById('dash').classList.remove('setup'))
  // Let the dashboard's toast go and its bars finish.
  await page.waitForTimeout(6000)

  // Stage coordinates of something in the main window.
  const inApp = async (locator, dx = 0.5, dy = 0.5) => {
    const box = await locator.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { x: r.x, y: r.y, w: r.width, h: r.height }
    })
    return [SHEET.x + (box.x + box.w * dx) * SHEET.scale, SHEET.y + (box.y + box.h * dy) * SHEET.scale]
  }
  const mouse = { at: REST }
  await page.mouse.move(...REST)
  // The drawn cursor keeps the time; the real mouse follows the same
  // curve on the clock, so hovers happen where the cursor is.
  const glide = async ([x, y], ms) => {
    const from = mouse.at
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
    const start = Date.now()
    const shown = page.evaluate(([x, y, ms]) => window.glide(x, y, ms), [x, y, ms])
    for (let k = 0; k < 1; ) {
      k = Math.min(1, (Date.now() - start) / ms)
      const e = ease(k)
      await page.mouse.move(from[0] + (x - from[0]) * e, from[1] + (y - from[1]) * e)
    }
    await shown
    mouse.at = [x, y]
  }
  const click = async () => {
    await page.evaluate(() => window.press(true))
    await page.mouse.down()
    await page.waitForTimeout(70)
    await page.mouse.up()
    await page.evaluate(() => window.press(false))
  }
  const glideClick = async (locator, ms, dx, dy) => {
    await glide(await inApp(locator, dx, dy), ms)
    await click()
  }
  const caption = (text) => (CARD ? null : page.evaluate((t) => window.caption(t), text))

  // The cover: the stage as it is now, which is the reel's first frame.
  const coverPng = join(work, 'cover.png')
  await page.screenshot({ path: coverPng })

  // Hold the first frame a moment, so trimming has room.
  await page.waitForTimeout(1000)
  const t0 = Date.now()
  const until = async (ms) => {
    const wait = t0 + ms - Date.now()
    if (wait > 0) await page.waitForTimeout(wait)
    else if (wait < -150) console.log(`  late by ${-wait} ms for ${ms}`)
  }
  const mark = async (what) => {
    console.log(`${((Date.now() - t0) / 1000).toFixed(2)} s  ${what}`)
    if (process.env.REEL_DEBUG) await page.screenshot({ path: join(process.env.REEL_DEBUG, `${String(Date.now() - t0).padStart(5, '0')}-${what.replace(/\W+/g, '-')}.png`), scale: 'css' })
  }

  // 0–4: log a row.
  await until(250)
  await caption('Log a day in a minute')
  await page.evaluate(() => {
    window.pointer(true)
    document.getElementById('dash').classList.add('away')
  })
  await glideClick(app.getByText('Type a task…').first(), 600, 0.3)
  await mark('row clicked')
  await page.keyboard.type('Design review', { delay: 30 })
  await page.keyboard.press('Tab')
  await page.keyboard.type('1h 30m', { delay: 50 })
  await mark('time typed')
  await until(2600)
  await page.keyboard.press('Enter')

  // 4–7: the day's suggestions, Add all.
  await until(2900)
  await caption('Pre-fill the day')
  await glideClick(app.locator('[data-action=toggle-suggestions]').first(), 450)
  await mark('suggestions open')
  await until(3900)
  await glideClick(app.locator('[data-action=add-all]').first(), 400)
  await mark('add all')
  if (CARD) {
    await glide(REST, 700)
    await until(4800)
    await page.evaluate(() => {
      document.getElementById('dash').classList.remove('away')
      window.pointer(false)
    })
    await until(CARD_LENGTH * 1000 + 300)
    await page.close()
    const video = await page.video().path()
    await ctx.close()
    await browser.close()
    encodeCard(await seamless({ work, video, coverPng, offset: (t0 - created) / 1000, length: CARD_LENGTH, dissolve: 1 }), OUT, [])
    rmSync(work, { recursive: true, force: true })
    return
  }
  await glide([1180, 330], 700)

  // 7–10: Backfill, from the command palette.
  await until(5600)
  await caption('Catch up')
  await page.keyboard.press('Control+k')
  await page.waitForTimeout(250)
  await page.keyboard.type('backf', { delay: 45 })
  await page.waitForTimeout(150)
  await page.keyboard.press('Enter')
  const addAllDay = app.locator('main').getByRole('button', { name: /^Add all/ }).first()
  await addAllDay.waitFor()
  await mark('backfill')
  await glideClick(addAllDay, 450)
  await mark('day filled')
  await page.waitForTimeout(350)
  // Click away from the day (the page's heading): it collapses.
  await glideClick(app.getByRole('heading', { name: /days? to backfill/ }).first(), 350, 0.9)
  await mark('day collapsed')

  // 10–13: the daily puzzle, solved.
  await until(9000)
  await caption('The daily puzzle')
  await glideClick(app.locator('nav a[href="/puzzle"]').first(), 420)
  const swatches = app.locator('main button[aria-label^="Swatch"]')
  await swatches.first().waitFor()
  const swatch = await app.locator('main').evaluate((main) => {
    const hex = main.innerText.match(/#[0-9A-F]{6}/i)[0]
    const rgb = `rgb(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)})`
    return [...main.querySelectorAll('button[aria-label^="Swatch"]')].findIndex((b) => getComputedStyle(b).backgroundColor === rgb)
  })
  await glideClick(swatches.nth(swatch), 420)
  await mark('puzzle solved')
  // Towards the result's streak as the result card appears (where the
  // app lays it out in its 1440 x 900 window).
  await glide([SHEET.x + 1121 * SHEET.scale, SHEET.y + 172 * SHEET.scale], 650)
  await mark('streak')

  // 13–16: the lead view, the dashboard, Export.
  await until(11800)
  await caption('Proof for leads')
  await glideClick(app.getByRole('button', { name: /^Account menu/ }).first(), 380)
  const lead = app.locator('[role^=menuitem]').filter({ hasText: 'Plus team dashboard' })
  await lead.waitFor()
  await glideClick(lead, 260)
  await mark('lead')
  const dashLink = app.locator('nav a[href="/dashboard"]').first()
  await dashLink.waitFor()
  await glideClick(dashLink, 340)
  await mark('dashboard link')
  const exportButton = app.getByRole('button', { name: 'Export', exact: true })
  await app.locator('[aria-label="Workload per person"] li').first().waitFor()
  await mark('dashboard')
  // The bars grow while the cursor travels to Export.
  await glideClick(exportButton, 520)
  const download = app.getByRole('button', { name: /^Download \./ })
  await download.waitFor()
  await glideClick(download, 320)
  await page.waitForTimeout(120)
  await mark('exporting')

  // 16–19: Import, through to the preview (once the export has finished
  // and its dialog has closed).
  await app.getByRole('dialog').waitFor({ state: 'detached' })
  await mark('export done')
  await until(15400)
  await caption('Bring the old sheet along')
  await glideClick(app.locator('nav a[href="/"]').first(), 420)
  const importButton = app.getByRole('button', { name: 'Import' }).first()
  await importButton.waitFor()
  await mark('my sheet')
  await glideClick(importButton, 420)
  await mark('import open')
  await app.locator('input[type=file]').setInputFiles(workbook)
  const next = app.getByRole('dialog').getByRole('button', { name: 'Next', exact: true })
  await next.waitFor()
  await mark('file read')
  await page.waitForTimeout(100)
  await glideClick(next, 320)
  await page.waitForTimeout(150)
  if (await next.count()) await glideClick(next, 200)
  await mark('import preview')
  // Hold on the preview a moment.
  await page.waitForTimeout(900)

  // 19–22: light, then dark again.
  await until(18500)
  await caption('Light and dark')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  const toggle = app.getByRole('button', { name: /^Switch to (light|dark) theme$/ })
  await glideClick(toggle, 500)
  await mark('light')
  const lightAt = (Date.now() - t0) / 1000
  // Hold on My Sheet in light, then back to dark.
  await page.waitForTimeout(1500)
  await click()
  await mark('dark again')

  // 22–24: back towards the first frame.
  await page.waitForTimeout(250)
  await caption('')
  await page.evaluate(() => {
    document.getElementById('dash').classList.remove('away')
    window.pointer(false)
  })
  await glide(REST, 700)
  // The reel runs 24 s, or a little longer if the app took its time; the
  // dissolve starts once the dashboard is back and the cursor has gone.
  const length = Math.max(LENGTH, Math.ceil(((Date.now() - t0) / 1000 + DISSOLVE - 0.9) * FPS) / FPS)
  await until(length * 1000 + 300)
  await mark(`end (${length.toFixed(2)} s)`)
  const offset = (t0 - created) / 1000

  await page.close()
  const video = await page.video().path()
  await ctx.close()
  await browser.close()

  // 3) The loop.
  const loop = await seamless({ work, video, coverPng, offset, length, dissolve: DISSOLVE })

  // Best quality that fits: start sharp, ease off only if over the limit.
  const encode = (name, width, limit) => {
    const scale = width === W ? [] : ['-vf', `scale=${width}:-2:flags=lanczos`]
    const webm = join(OUT, `${name}.webm`)
    const mp4 = join(OUT, `${name}.mp4`)
    const runs = {
      webm: (crf) => ffmpeg(['-i', loop, '-an', ...scale, '-c:v', 'libvpx-vp9', '-crf', String(crf), '-b:v', '0', '-row-mt', '1', '-pix_fmt', 'yuv420p', '-r', String(FPS), webm]),
      mp4: (crf) => ffmpeg(['-i', loop, '-an', ...scale, '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', mp4]),
    }
    for (const [kind, file, crfs] of [
      ['webm', webm, [34, 37, 40, 43, 46, 49, 52]],
      ['mp4', mp4, [23, 25, 27, 29, 31, 33, 35]],
    ]) {
      for (const crf of crfs) {
        runs[kind](crf)
        const size = statSync(file).size
        console.log(`${name}.${kind} crf ${crf}: ${Math.round(size / 1024)} KB`)
        if (size <= limit) break
      }
    }
  }
  if (!SMALL_ONLY) encode('reel', W, 1.5 * 1024 * 1024)
  encode('reel-800', 800, 600 * 1024)

  // The cover at three widths. The smallest has the tightest budget.
  for (const [file, width, quality] of SMALL_ONLY ? [] : [
    ['cover.webp', 1600, 85],
    ['cover-1200.webp', 1200, 85],
    ['cover-800.webp', 800, 80],
  ]) {
    const out = join(OUT, file)
    for (let q = quality; q >= 50; q -= 5) {
      await sharp(coverPng).resize(width, null, { kernel: 'lanczos3' }).webp({ quality: q, effort: 6 }).toFile(out)
      const limit = width === 800 ? 30 * 1024 : 250 * 1024
      const size = statSync(out).size
      console.log(`${file} q${q}: ${Math.round(size / 1024)} KB`)
      if (size <= limit) break
    }
  }

  if (PREVIEW) {
    mkdirSync(PREVIEW, { recursive: true })
    copyFileSync(loop, join(PREVIEW, 'loop.mkv'))
    // The switch to light and back.
    ffmpeg(['-ss', (lightAt - 1).toFixed(2), '-t', '3.4', '-i', loop, '-vf', 'fps=12,scale=800:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=160[p];[s1][p]paletteuse=dither=bayer:bayer_scale=4', join(PREVIEW, 'toggle.gif')])
    // A contact sheet of the loop.
    const times = [0, 3, 6, 9, 12, 15, 18, 21, 23]
    const tiles = []
    for (const t of times) {
      const f = join(work, `f${t}.png`)
      ffmpeg(['-ss', String(t), '-i', loop, '-frames:v', '1', f])
      const label = Buffer.from(`<svg width="533" height="36" xmlns="http://www.w3.org/2000/svg"><text x="8" y="25" font-family="sans-serif" font-size="20">${t} s</text></svg>`)
      tiles.push(await sharp({ create: { width: 533, height: 369, channels: 3, background: CHIP.bg } }).composite([{ input: await sharp(f).resize(533).toBuffer(), top: 36, left: 0 }, { input: label, top: 0, left: 0 }]).png().toBuffer())
    }
    await sharp({ create: { width: 533 * 3 + 16, height: 369 * 3 + 16, channels: 3, background: CHIP.bg } })
      .composite(tiles.map((input, i) => ({ input, left: (i % 3) * 541, top: Math.floor(i / 3) * 377 })))
      .png()
      .toFile(join(PREVIEW, 'frames.png'))
    console.log(`preview: ${PREVIEW}`)
  }
  rmSync(work, { recursive: true, force: true })
  console.log(`reel: ${OUT}`)
}

await main()
