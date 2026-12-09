/* The case studies' pixel reactions: original loops of 8 frames, drawn here
   cell by cell in the pixel skies' colours (scripts/pixel-sky.mjs, S).

     node scripts/reactions.mjs [--preview <dir>]

   Writes public/work/<folder>/reaction.png: the frames side by side, each
   128 x 72, shown larger with crisp pixels (components/casePage/
   Reaction.tsx). Frame 0 is the one shown with reduced motion, so it
   carries the joke by itself. --preview also writes each strip as rows,
   enlarged, to look at. */

import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import sharp from 'sharp'
import { S } from './pixel-sky.mjs'

const W = 128
const H = 72
const N = 8

/* A 5-high pixel alphabet, only the letters used. */
const FONT = {
  U: ['101', '101', '101', '101', '111'],
  N: ['10001', '11001', '10101', '10011', '10001'],
  K: ['101', '101', '110', '101', '101'],
  O: ['111', '101', '101', '101', '111'],
  W: ['10001', '10001', '10101', '10101', '01010'],
  1: ['010', '110', '010', '010', '111'],
  2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '011', '001', '111'],
  '?': ['01110', '10001', '00010', '00100', '00000', '00100'],
}

function canvas(background) {
  const data = Buffer.alloc(W * H * 3)
  const px = (x, y, c) => {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || y < 0 || x >= W || y >= H) return
    data.writeUIntBE(c, (y * W + x) * 3, 3)
  }
  const rect = (x, y, w, h, c) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c)
  }
  const disc = (cx, cy, r, c) => {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) px(cx + x, cy + y, c)
  }
  const line = (x0, y0, x1, y1, c, thick = 1) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
    for (let i = 0; i <= steps; i++) rect(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), thick, thick, c)
  }
  const text = (str, x, y, c, scale = 1) => {
    for (const ch of str) {
      const glyph = FONT[ch]
      glyph.forEach((row, j) => [...row].forEach((on, i) => on === '1' && rect(x + i * scale, y + j * scale, scale, scale, c)))
      x += (glyph[0].length + 1) * scale
    }
  }
  rect(0, 0, W, H, background)
  return { data, px, rect, disc, line, text }
}

/* ---- Dayframe: week three of the monthly sheet is empty, and a tumbleweed
   crosses it ---------------------------------------------------------------- */
function dayframe(f) {
  const c = canvas(S.meadowSky3)
  // Desk.
  c.rect(0, 60, W, 3, S.stone3)
  c.rect(0, 63, W, 9, S.camel)
  // Monitor and its stand.
  c.rect(82, 52, 10, 6, S.road2)
  c.rect(74, 58, 26, 2, S.road2)
  c.rect(46, 4, 78, 49, S.ship)
  c.rect(48, 6, 74, 45, S.paperWarm)
  // The sheet: a header row, then three weeks.
  c.rect(48, 6, 74, 6, S.meadow1)
  for (let x = 62; x < 122; x += 12) c.rect(x, 6, 1, 45, S.stone1)
  for (const y of [12, 25, 38]) c.rect(48, y, 74, 1, S.stone2)
  ;[1, 2, 3].forEach((week, i) => {
    const y = 16 + i * 13
    c.text('W', 50, y, S.road3)
    c.text(String(week), 56, y, S.road3)
  })
  const bars = [
    [S.near, S.meadow5, S.kiteYellow, S.near, S.meadow5],
    [S.meadow5, S.near, S.near, S.kiteYellow, S.near],
  ]
  bars.forEach((row, w) =>
    row.forEach((color, d) => {
      c.rect(64 + d * 12, 15 + w * 13, 7 + ((d + w) % 2), 2, color)
      c.rect(64 + d * 12, 19 + w * 13, 5, 2, S.stone2)
    }),
  )
  // The tumbleweed, only inside the screen.
  const x = 54 + ((((86 - 54 - f * 8) % 64) + 64) % 64)
  const y = 44 - [0, 2, 3, 2, 0, 2, 3, 2][f]
  const clip = (px, py, color) => px >= 48 && px < 122 && py >= 39 && py < 51 && c.px(px, py, color)
  for (let a = 0; a < 40; a++) {
    const t = (a / 40) * Math.PI * 2
    const r = 5 + (a % 3 === 0 ? 0 : -0.6)
    clip(x + Math.cos(t) * r, y + Math.sin(t) * r, S.camel)
  }
  for (let spoke = 0; spoke < 5; spoke++) {
    const t = (spoke / 5) * Math.PI * 2 - (f / N) * Math.PI * 2
    for (let r = 0; r <= 4; r++) {
      clip(x + Math.cos(t + r * 0.28) * r, y + Math.sin(t + r * 0.28) * r, spoke % 2 ? S.wet : S.camelDeep)
    }
  }
  clip(x + 8, 49, S.sand1)
  clip(x + 11, 47, S.sand1)
  // The designer, on a chair, looking at it.
  c.rect(8, 34, 3, 26, S.lamp)
  c.rect(8, 50, 20, 3, S.lamp)
  c.rect(13, 36, 15, 20, S.kiteTeal)
  c.rect(26, 46, 14, 4, S.kiteTeal)
  c.rect(39, 47, 4, 3, S.sand1)
  c.disc(22, 25, 9, S.sand1)
  c.rect(13, 15, 17, 6, S.palm)
  c.rect(12, 18, 6, 14, S.palm)
  if (f === 5) c.rect(27, 25, 2, 1, S.camelDeep)
  else c.rect(27, 24, 2, 2, S.nightPalm)
  c.rect(27, 30, 3, 1, S.camelDeep)
  // A mug, and its steam.
  c.rect(37, 53, 7, 7, S.camelSaddle)
  c.rect(44, 54, 2, 3, S.camelSaddle)
  const drift = f % 2
  c.px(39 + drift, 50, S.rainSky3)
  c.px(40 - drift, 48, S.rainSky3)
  c.px(39 + drift, 46, S.rainSky3)
  return c.data
}

/* ---- Oro: a question on a clipboard is stamped Unknown; the stamp that
   says No is struck out ----------------------------------------------------- */
function oro(f) {
  const c = canvas(S.water2)
  c.rect(0, 66, W, 6, S.meadow2)
  c.rect(30, 6, 68, 64, S.stone3)
  c.rect(34, 11, 60, 55, S.cloudDay)
  c.rect(52, 3, 24, 8, S.road2)
  c.rect(58, 1, 12, 3, S.road2)
  // The question and its empty answer.
  c.rect(39, 16, 34, 2, S.rainSky3)
  c.rect(39, 20, 24, 2, S.rainSky3)
  c.text('?', 76, 14, S.ship, 3)
  for (let x = 39; x < 90; x += 5) c.rect(x, 34, 3, 1, S.rainSky3)

  const unknown = (y) => {
    // Dashed edge, as missing data has in the product.
    for (let x = 41; x < 87; x += 5) {
      c.rect(x, y, 3, 2, S.treeDeep)
      c.rect(x, y + 13, 3, 2, S.treeDeep)
    }
    for (let j = 0; j < 15; j += 5) {
      c.rect(40, y + j, 2, 3, S.treeDeep)
      c.rect(86, y + j, 2, 3, S.treeDeep)
    }
    c.text('UNKNOWN', 47, y + 5, S.treeDeep)
  }
  const no = (cross) => {
    c.rect(54, 52, 20, 11, S.camelSaddle)
    c.rect(55, 53, 18, 9, S.cloudDay)
    c.text('NO', 60, 55, S.camelSaddle)
    if (cross > 0) c.line(50, 63, 50 + 27 * cross, 63 - 13 * cross, S.nightCity)
  }
  // Frame 0 is the whole story; 1 to 7 build back up to it.
  const state = [{ u: 0, no: 1 }, {}, { u: -14, tool: true }, { u: 0, tool: true }, { u: 0 }, { u: 0, no: 0 }, { u: 0, no: 0.5 }, { u: 0, no: 1 }][f]
  if (state.u !== undefined) unknown(32 + state.u)
  if (state.tool) {
    const y = 32 + state.u
    c.rect(56, y - 5, 16, 5, S.camel)
    c.rect(61, y - 12, 6, 7, S.camelDeep)
    c.disc(64, y - 14, 4, S.camelDeep)
  }
  if (state.no !== undefined) no(state.no)
  return c.data
}

/* ---- Shukar Hai: a goat on one side, a box of food on the other ---------- */
function shukar(f) {
  const c = canvas(S.faceGold)
  c.rect(0, 40, W, 16, S.windowGold)
  c.rect(0, 56, W, 16, S.sand1)
  c.rect(0, 56, W, 2, S.wet)
  c.disc(112, 14, 7, S.sunDay)
  // The goat: Aqeeqah.
  const chew = f % 2
  c.rect(12, 42, 24, 13, S.paperWarm)
  for (const x of [13, 18, 28, 33]) c.rect(x, 55, 3, 9, S.camel)
  c.rect(16, 45, 8, 6, S.stone2)
  c.rect(32, 32, 9, 12, S.paperWarm)
  c.rect(37, 34, 8, 8, S.paperWarm)
  c.line(34, 31, 30, 27, S.camelDeep, 2)
  c.line(39, 31, 39, 27, S.camelDeep, 2)
  c.rect(30, 33, 3, 6, S.stone3)
  c.rect(40, 36, 2, 2, S.nightPalm)
  c.rect(43, 40 + chew, 3, 1, S.camelDeep)
  c.rect(40, 42, 2, 4, S.stone2)
  c.rect(10, 40, 4, 4, S.paperWarm)
  // The box: Dawat in a Box.
  c.rect(90, 42, 28, 22, S.camelSaddle)
  c.rect(88, 38, 32, 6, S.sunDay)
  c.rect(98, 48, 12, 10, S.paperWarm)
  c.rect(101, 51, 6, 2, S.camelSaddle)
  c.rect(101, 55, 4, 1, S.camelSaddle)
  const steam = f % 4 < 2 ? 0 : 1
  for (const x of [96, 104, 112]) {
    c.px(x + steam, 35, S.windowTaupe)
    c.px(x + 1 - steam, 33, S.windowTaupe)
    c.px(x + steam, 31, S.windowTaupe)
  }
  // The person in between, looking one way and then the other.
  const look = [-1, -1, -1, 0, 1, 1, 1, 0][f]
  c.rect(55, 40, 18, 18, S.tankBlue)
  c.rect(51, 42, 4, 11, S.tankBlue)
  c.rect(73, 42, 4, 11, S.tankBlue)
  c.rect(58, 58, 5, 8, S.ship)
  c.rect(66, 58, 5, 8, S.ship)
  c.disc(64 + look, 30, 9, S.sand1)
  c.rect(56 + look, 20, 17, 6, S.palm)
  c.rect(60 + look * 3, 29, 2, 2, S.nightPalm)
  c.rect(67 + look * 3, 29, 2, 2, S.nightPalm)
  c.rect(62 + look * 2, 35, 5, 1, S.camelDeep)
  // The question.
  c.text('?', 59, 3 + [0, 1, 1, 0, 0, 1, 1, 0][f], S.camelDeep, 2)
  return c.data
}

const i = process.argv.indexOf('--preview')
const preview = i > 0 ? resolve(process.argv[i + 1]) : null
if (preview) mkdirSync(preview, { recursive: true })

for (const [folder, draw] of [
  ['dayframe', dayframe],
  ['oro-patient', oro],
  ['shukar-hai-new', shukar],
]) {
  const frames = Array.from({ length: N }, (_, f) => ({ input: draw(f), raw: { width: W, height: H, channels: 3 } }))
  const sheet = (cols) =>
    sharp({ create: { width: W * cols, height: H * Math.ceil(N / cols), channels: 3, background: '#000' } })
      .composite(frames.map((frame, f) => ({ ...frame, left: (f % cols) * W, top: Math.floor(f / cols) * H })))
      .png({ palette: true, compressionLevel: 9 })
      .toBuffer()
  const strip = await sheet(N)
  if (strip.length > 40 * 1024) throw new Error(`${folder}: the reaction is over 40 KB`)
  mkdirSync(resolve('public/work', folder), { recursive: true })
  writeFileSync(resolve('public/work', folder, 'reaction.png'), strip)
  if (preview) await sharp(await sheet(2)).resize(W * 8, null, { kernel: 'nearest' }).png().toFile(join(preview, `${folder}.png`))
  console.log(`${folder}: ${N} frames, ${(strip.length / 1024).toFixed(1)} KB`)
}
