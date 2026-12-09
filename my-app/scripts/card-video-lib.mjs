/* The home cards' hover videos: a stage page the size of the card (the sky,
   and the screens where the still has them) drawn frame by frame, so the
   video lines up with the still to the pixel and loops with no seam.

   24 fps, 1200px wide, no sound, WebM (VP9) and MP4 (H.264), each under
   450 KB. Frame 0 is the still. Needs ffmpeg. */

import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

export const FPS = 24
export const STAGE_W = 1600
const LIMIT = 450 * 1024

/** The site's soft shadow, as on the stills. Run from my-app. */
export function softShadow() {
  const css = readFileSync(resolve('src/index.css'), 'utf8')
  return /--shadow-soft:\s*([^;]+);/.exec(css.slice(css.indexOf(':root:not([data-mode="sketch"]) {')))[1].trim()
}

export const dataUrl = (buf) => `data:image/png;base64,${buf.toString('base64')}`

/** Ease in and out, 0 to 1. */
export const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
/** How far through the span from..to (seconds) time t is, 0 to 1. */
export const span = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)))

/** The stage: `sky` (a PNG) behind `body` (absolutely placed elements). */
export const stage = (height, sky, body) =>
  `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0}#c{position:relative;width:${STAGE_W}px;height:${height}px;overflow:hidden;background:url(${dataUrl(sky)}) 0 0/100% 100%}.w{position:absolute;overflow:hidden;box-shadow:${softShadow()}}.w img{position:absolute;left:0;top:0;display:block;width:100%}</style></head><body><div id="c">${body}</div></body></html>`

/** Sets images and waits until they can be painted: {id: {src?, y?, opacity?}}. */
export const paint = (page, state) =>
  page.evaluate(async (state) => {
    const wait = []
    for (const [id, s] of Object.entries(state)) {
      const el = document.getElementById(id)
      if (s.src !== undefined && el.getAttribute('src') !== s.src) {
        el.setAttribute('src', s.src)
        wait.push(el.decode())
      }
      if (s.y !== undefined) el.style.transform = `translateY(${s.y}px)`
      if (s.opacity !== undefined) el.style.opacity = String(s.opacity)
    }
    await Promise.all(wait)
  }, state)

/** Record `seconds` of the stage and write out/card.webm and out/card.mp4
    (1200 wide). frame(page, t) draws the moment t. For another size or name:
    scale (the stage's device scale factor) and outputs, a list of
    { name, width, limit } to encode. */
export async function recordCard({ browser, height, html, seconds, frame, out, scale = 1200 / STAGE_W, outputs = [{}], onFrame }) {
  const work = mkdtempSync(join(tmpdir(), 'card-video-'))
  const page = await browser.newPage({ viewport: { width: STAGE_W, height }, deviceScaleFactor: scale })
  await page.setContent(html, { waitUntil: 'load' })
  const count = Math.round(seconds * FPS)
  for (let i = 0; i < count; i++) {
    await frame(page, i / FPS)
    await page.screenshot({ path: join(work, `f${String(i).padStart(4, '0')}.png`) })
    if (i === 0) onFrame?.(await page.screenshot())
  }
  await page.close()
  for (const o of outputs) encodeCard(join(work, 'f%04d.png'), out, undefined, o)
  rmSync(work, { recursive: true, force: true })
}

/** Encode a frame sequence (or any ffmpeg input) into out/<name>.webm and
    .mp4, at `width`, each under `limit` bytes. */
export function encodeCard(input, out, inputArgs = ['-framerate', String(FPS)], { name = 'card', width = 1200, limit = LIMIT } = {}) {
  mkdirSync(out, { recursive: true })
  /* Converted and tagged as BT.709, so the video's colours match the still
     it fades from. */
  const common = ['-an', '-vf', `scale=${width}:-2:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-color_range', 'tv', '-r', String(FPS)]
  const kinds = {
    webm: [(crf) => ['-c:v', 'libvpx-vp9', '-crf', String(crf), '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '1'], [32, 36, 40, 44, 48, 52, 56]],
    mp4: [(crf) => ['-c:v', 'libx264', '-preset', 'veryslow', '-crf', String(crf), '-movflags', '+faststart'], [22, 25, 28, 31, 34, 37]],
  }
  for (const [kind, [codec, crfs]] of Object.entries(kinds)) {
    const file = join(out, `${name}.${kind}`)
    let size = Infinity
    for (const crf of crfs) {
      const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...inputArgs, '-i', input, ...common, ...codec(crf), file], { stdio: 'inherit' })
      if (r.status !== 0) throw new Error('ffmpeg failed')
      size = statSync(file).size
      if (size <= limit) {
        console.log(`  ${name}.${kind} crf ${crf}: ${Math.round(size / 1024)} KB`)
        break
      }
    }
    if (size > limit) throw new Error(`${file} is over ${Math.round(limit / 1024)} KB`)
  }
}
