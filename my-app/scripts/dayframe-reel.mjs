/* The Dayframe cover reel: the real app, driven by Playwright and recorded
   with recordVideo, on the cover's pixel sky. Re-run it after UI changes.

   Needs the Dayframe prototype's dev server on http://localhost:5180 (in
   the Dayframe project: npx vite --port 5180), ffmpeg on the PATH, and
   this project's Playwright and sharp.

     node scripts/dayframe-reel.mjs [--out public/work/dayframe] [--preview <dir>]

   Writes reel.webm (VP9) and reel.mp4 (H.264), 1600x1000, 30 fps, 8 s,
   no audio, to --out, and with --preview a 3 s GIF (reel-preview.gif).

   The stage is an HTML page served from the app's own origin, so the app
   runs in it as it does in a browser: the sky as its background, My Sheet
   in an iframe where the cover has it (signed in as Usaid, designer), and
   the lead dashboard in a second iframe where the cover has its crop. The
   dashboard runs on http://[::1]:5180, a second origin, so it keeps its
   own session (lead) while the sheet keeps the designer's. Both use the
   portfolio seed (?seed=portfolio): invented names, the stills' data.

   Storyboard, 8 s, looping (times from the reel's start):
     0.0–1.5  click the empty row on My Sheet, type a task (a real one from
              the seed for its project), Tab, type "1h 30m"; the cell
              shows "= 1h 30m"
     1.5–3.5  open the day's suggestions (faded rows), click "Add all",
              the rows fill in
     3.5–5.0  the day settles: the suggestions chip clears, the day's total
              updates (the app has no separate "done" chip on a day)
     5.0–7.0  the lead dashboard slides in over the bottom-right corner and
              its workload bars grow (the app's own animation)
     7.0–8.0  the dashboard slides away, the cursor eases home, and the
              picture dissolves back into the first frame, so it loops

   The cursor is drawn by the stage (a recording shows none), moving with
   easing in step with Playwright's real mouse. Nothing enters the grid
   card's chip zones (top left 30% x 12%, bottom left 40% x 20%). */

import { chromium } from 'playwright'
import sharp from 'sharp'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { sky } from './pixel-sky.mjs'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : fallback
}
const OUT = resolve(arg('out', 'public/work/dayframe'))
const PREVIEW = arg('preview') && resolve(arg('preview'))
const APP = 'http://localhost:5180'
const DASH_APP = 'http://[::1]:5180'
const W = 1600
const H = 1000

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

/* The cover's layout, in the 1600 x 1000 frame. The sheet is the app's
   1440 x 900 window; the dashboard is its window from x 280 (past the
   sidebar). */
const SHEET = { x: 80, y: 140, scale: 1040 / 1440 }
const DASH = { x: 860, y: 392, w: 880, scale: 880 / 1160, skip: 280 }
const RADIUS = 28
const SHADOW = '0 2px 4px rgb(16 16 16 / 0.04), 0 24px 64px -16px rgb(16 16 16 / 0.12)'
/** Where the cursor rests at the start and end of the loop. */
const REST = [760, 600]

const CURSOR = `<svg width="22" height="28" viewBox="0 0 22 28" xmlns="http://www.w3.org/2000/svg"><path d="M2 2v20.5l5.2-4.9 3.4 7.8 3.6-1.6-3.4-7.6H18L2 2z" fill="#1a1a1a" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`

async function stageHtml() {
  const s = sky(COVER_SKY)
  const png = await sharp(s.data, { raw: { width: s.width, height: s.height, channels: 3 } }).png().toBuffer()
  return `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:${W}px;height:${H}px;overflow:clip}
#stage{position:fixed;inset:0;overflow:clip}
body{background:url(data:image/png;base64,${png.toString('base64')}) 0 0/${W}px ${H}px;image-rendering:pixelated;position:relative}
.win{position:absolute;overflow:hidden;border-radius:${RADIUS}px;box-shadow:${SHADOW};background:#fff}
.win iframe{position:absolute;left:0;top:0;width:1440px;height:900px;border:0;transform-origin:0 0}
#sheet{left:${SHEET.x}px;top:${SHEET.y}px;width:${1440 * SHEET.scale}px;height:${900 * SHEET.scale}px}
#sheet iframe{transform:scale(${SHEET.scale})}
#dash{left:${DASH.x}px;top:${DASH.y}px;width:${DASH.w}px;height:${900 * DASH.scale}px;transform:translate(${W - DASH.x + 40}px,${H - DASH.y + 40}px);transition:transform 600ms cubic-bezier(.22,1,.36,1)}
#dash.parked{display:none}
#dash.in{transform:none}
#dash.setup{transform:none;opacity:0;transition:none;left:0;top:0;width:1440px;height:900px}
#dash.setup iframe{transform:none}
#dash.out{transition:transform 800ms cubic-bezier(.65,0,.35,1)}
#dash iframe{transform:translate(${-DASH.skip * DASH.scale}px,0) scale(${DASH.scale})}
#cursor{position:absolute;left:0;top:0;z-index:10;pointer-events:none;transform-origin:2px 2px;transition:scale 90ms}
#cursor.down{scale:.86}
</style></head><body>
<div id="stage"><div class="win" id="sheet"><iframe src="${APP}/" title="My Sheet"></iframe></div>
<div class="win setup" id="dash"><iframe title="Dashboard"></iframe></div>
<div id="cursor">${CURSOR}</div></div>
<script>
const c = document.getElementById('cursor')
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

async function main() {
  mkdirSync(OUT, { recursive: true })
  const work = mkdtempSync(join(tmpdir(), 'dayframe-reel-'))
  // The stage (localhost) frames the dashboard from [::1]; Chromium's
  // local-network checks would block that loopback-to-loopback frame.
  const browser = await chromium.launch({ args: ['--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights'] })

  // 1) The sheet's state before the reel, as on the cover: today's
  //    standup and team sync confirmed from their suggestions.
  const prep = await browser.newContext({ viewport: { width: 1440, height: 900 } })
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
  const state = await prep.storageState()
  await prep.close()

  // 2) The stage, recorded.
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, storageState: state, recordVideo: { dir: work, size: { width: W, height: H } } })
  const page = await ctx.newPage()
  const created = Date.now()
  page.on('pageerror', (e) => console.log('page error:', e.message))
  const html = await stageHtml()
  await page.route(`${APP}/__reel`, (route) => route.fulfill({ contentType: 'text/html', body: html }))
  await page.goto(`${APP}/__reel`)
  const sheet = page.frameLocator('#sheet iframe')
  await sheet.getByText('Type a task…').first().waitFor()

  // The dashboard's own session, on the second origin: signed in, then
  // switched to the lead role, parked on My Work until its moment.
  await page.evaluate((src) => (document.querySelector('#dash iframe').src = src), `${DASH_APP}/?seed=portfolio`)
  const dashFrame = () => page.frames().find((f) => f.url().startsWith(DASH_APP))
  await page.waitForFunction(() => document.querySelector('#dash iframe').contentWindow, null, { timeout: 10000 })
  await page.waitForTimeout(1500)
  const dash = dashFrame()
  if (!dash) throw new Error(`dashboard frame not found: ${page.frames().map((f) => f.url()).join(', ')}`)
  await dash.waitForLoadState('networkidle')
  await signIn(dash)
  await dash.getByRole('button', { name: /Usaid/ }).first().click()
  await dash.waitForTimeout(500)
  await dash.locator('[role^=menuitem]').filter({ hasText: 'Plus team dashboard' }).click()
  await dash.waitForTimeout(1200)
  await dash.evaluate(() => {
    history.pushState({}, '', '/me')
    dispatchEvent(new PopStateEvent('popstate'))
  })
  await dash.waitForTimeout(1500)
  // Signed in where it will sit (invisible), then parked off the frame
  // with no layout (display: none), so that when its route renders, the
  // app's bar animations wait until the window appears.
  await page.evaluate(() => {
    const d = document.getElementById('dash')
    d.classList.remove('setup')
    d.classList.add('parked')
  })

  // Stage coordinates of something in the sheet.
  const inSheet = async (locator, dx = 0.5, dy = 0.5) => {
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

  // Hold the first frame a moment, so trimming has room.
  await page.waitForTimeout(1200)
  const t0 = Date.now()
  const until = async (ms) => {
    const wait = t0 + ms - Date.now()
    if (wait > 0) await page.waitForTimeout(wait)
  }
  const mark = async (what) => {
    console.log(`${((Date.now() - t0) / 1000).toFixed(2)} s  ${what}`)
    if (process.env.REEL_DEBUG) await page.screenshot({ path: join(process.env.REEL_DEBUG, `${what.replace(/\W+/g, '-')}.png`) })
  }

  // 0.0–1.5: a new row.
  await glide(await inSheet(sheet.getByText('Type a task…').first(), 0.3), 450)
  await click()
  await mark('row clicked')
  await page.keyboard.type('Design review', { delay: 28 })
  await page.keyboard.press('Tab')
  await page.keyboard.type('1h 30m', { delay: 45 })
  await mark('time typed')
  await until(1450)
  await page.keyboard.press('Enter')

  // 1.5–3.5: suggestions, Add all.
  const chip = sheet.locator('[data-action=toggle-suggestions]').first()
  await glide(await inSheet(chip), 420)
  await click()
  await mark('suggestions open')
  await until(2550)
  await glide(await inSheet(sheet.locator('[data-action=add-all]').first()), 330)
  await click()
  await mark('add all')

  // 3.5–5.0: the day settles (its total and the week's update; the two
  // suggestions without a time stay, as the app's toast says); the cursor
  // moves off to the side.
  await until(3500)
  await glide([1180, 300], 700)

  // 5.0–7.0: the dashboard (opened on its route while still parked, so
  // its data is in) slides in, and its bars grow as it gets a layout.
  await until(4300)
  await dash.evaluate(() => {
    history.pushState({}, '', '/dashboard')
    dispatchEvent(new PopStateEvent('popstate'))
  })
  await dash.waitForSelector('[aria-label="Workload per person"] li', { state: 'attached' })
  await until(5000)
  await page.evaluate(() => {
    const d = document.getElementById('dash')
    d.classList.remove('parked')
    d.offsetWidth
    d.classList.add('in')
  })
  await mark('dashboard in')
  await until(7000)

  // 7.0–8.0: back towards the first frame.
  await page.evaluate(() => {
    const d = document.getElementById('dash')
    d.classList.add('out')
    d.classList.remove('in')
  })
  await glide(REST, 800)
  await until(8300)
  await mark('end')
  const offset = (t0 - created) / 1000

  await page.close()
  const video = await page.video().path()
  await ctx.close()
  await browser.close()

  // 3) Cut 8 s from t0, to 30 fps, and dissolve the last second into the
  //    first frame so the loop has no seam.
  const ffmpeg = (args) => {
    const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' })
    if (r.status !== 0) throw new Error('ffmpeg failed')
  }
  const cut = join(work, 'cut.mkv')
  ffmpeg(['-ss', offset.toFixed(3), '-i', video, '-t', '8', '-vf', `fps=30,scale=${W}:${H}:flags=lanczos`, '-c:v', 'ffv1', cut])
  const first = join(work, 'first.png')
  ffmpeg(['-i', cut, '-frames:v', '1', first])
  const loop = join(work, 'loop.mkv')
  ffmpeg([
    '-i', cut,
    '-loop', '1', '-framerate', '30', '-t', '1', '-i', first,
    '-filter_complex', '[0:v]format=yuv420p,fps=30,settb=1/30,setpts=PTS-STARTPTS[a];[1:v]format=yuv420p,fps=30,settb=1/30,setpts=PTS-STARTPTS[b];[a][b]xfade=transition=fade:duration=1:offset=7,trim=duration=8[v]',
    '-map', '[v]', '-c:v', 'ffv1', loop,
  ])

  const webm = join(OUT, 'reel.webm')
  const mp4 = join(OUT, 'reel.mp4')
  const LIMIT = 700 * 1024
  const encode = {
    webm: (crf) => ffmpeg(['-i', loop, '-an', '-c:v', 'libvpx-vp9', '-crf', String(crf), '-b:v', '0', '-row-mt', '1', '-pix_fmt', 'yuv420p', '-r', '30', webm]),
    mp4: (crf) => ffmpeg(['-i', loop, '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', mp4]),
  }
  // Best quality that fits: start sharp, ease off only if over the limit.
  for (const [kind, file, crfs] of [
    ['webm', webm, [32, 36, 40, 44, 48]],
    ['mp4', mp4, [22, 25, 28, 31, 34]],
  ]) {
    for (const crf of crfs) {
      encode[kind](crf)
      const size = statSync(file).size
      console.log(`${kind} crf ${crf}: ${Math.round(size / 1024)} KB`)
      if (size <= LIMIT) break
    }
  }

  if (PREVIEW) {
    mkdirSync(PREVIEW, { recursive: true })
    const gif = join(PREVIEW, 'reel-preview.gif')
    // 3 s from the middle: the day filling in and the dashboard arriving.
    ffmpeg(['-ss', '3', '-t', '3', '-i', loop, '-vf', 'fps=15,scale=800:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer:bayer_scale=4', gif])
    console.log(`preview: ${gif}`)
  }
  for (const f of readdirSync(work)) rmSync(join(work, f), { force: true })
  rmSync(work, { recursive: true, force: true })
  console.log(`reel: ${webm}, ${mp4}`)
}

await main()
