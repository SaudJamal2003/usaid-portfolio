/* Pixel skies for the case study images: a seeded generator in the hero
   band's pixel language (components/default/pixel/scenes.ts). The sky is a
   grid of square cells, filled from short colour ramps with ordered (4x4
   Bayer) dithering between steps and a faint per-cell variation in
   brightness, so gradients read as mosaic tiles; clouds are soft, flat-
   bottomed heaps with dithered edges and a deeper shade underneath; a
   strip of pixel ground sits at the bottom.

   Palettes are built from the site's tokens (src/index.css) plus the hero
   scenes' own artwork colours, so nothing here introduces a new colour of
   its own. Only "dawn" (Dayframe) exists for now; another case study adds
   its palette to PALETTES and passes its name.

   As a module:
     import { sky } from './pixel-sky.mjs'
     const { data, width, height } = sky({ palette: 'dawn', seed: 1, height: 1000 })
     // data: raw RGB bytes, width x height

   From the command line (writes WebP, 1600 wide unless --width):
     node scripts/pixel-sky.mjs --out sky.webp --seed 1 --height 1000 \
       --sun 0.74,0.7 --clouds 0.55 --dither 1 --time 0.2 --quiet 0 \
       --calm 0,0.8,0.4,0.2 --calm 0,0,0.3,0.12

   Parameters (all optional):
     palette  name in PALETTES ('dawn')
     seed     integer; the same seed gives the same sky
     width, height  output size in px (1600 x 1000)
     cell     cell size in px (7: about the hero's 5px cells once a
              1600px image is shown about 1120px wide)
     time     0 to 1, time of day: low is just after sunrise (a thin warm
              band at the horizon, the sun low), higher lifts the warm
              light up the sky and the sun with it
     sun      [x, y] as fractions of the image; y is the sun's centre.
              Leave y out to take it from time
     clouds   0 to 1, cloud density
     dither   0 to 1, how much the ramps dither between steps (0: hard bands)
     quiet    0 to 1, for backgrounds behind screenshots: lighter, lower
              contrast, fewer clouds, a flatter ground
     calm     rectangles [x, y, w, h] in fractions where nothing busy goes:
              no clouds, no sun, no ground detail (the grid card's chips
              sit in the top-left and bottom-left)
     ground   0 to 1, the ground strip's height as a fraction (0.1) */

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const HERE = dirname(fileURLToPath(import.meta.url))

/* ------------------------------------------------------------ colours */

const css = readFileSync(resolve(HERE, '../src/index.css'), 'utf8')
/** A token's first value in a block, the block found by its selector. */
function token(name, selector = ':root {') {
  const block = css.slice(css.indexOf(selector))
  const m = new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`).exec(block)
  if (!m) throw new Error(`pixel-sky: no ${name} under ${selector}`)
  return m[1]
}

const hex = (v) => parseInt(v.slice(1), 16)
const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255]
function mix(a, b, t) {
  const [ar, ag, ab] = rgb(a)
  const [br, bg, bb] = rgb(b)
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t)
}

/* Tokens: the default look's orange accent and its display orange; sketch
   mode's cream paper and card; the peach surface. Artwork colours from
   the hero's seafront scene (scenes.ts): its rose cloud underside and its
   plum city, for the cloud shadows and the ground. */
const T = {
  accent: hex(token('--accent', ':root:not([data-mode="sketch"]) {')),
  accentDisplay: hex(token('--accent-display', ':root:not([data-mode="sketch"]) {')),
  cream: hex(token('--bg')),
  card: hex(token('--surface')),
  peach: hex(token('--peach')),
}
const HERO = { rose: hex('#e8aeb4'), roseLight: hex('#f6c9c2'), plum: hex('#8d86b1'), plumDeep: hex('#7c76a3') }

export const PALETTES = {
  /* Dawn: peach to warm orange, an orange sun in a cream glow, cream clouds with rose
     and plum undersides, a rose-plum ground. Warm and calm. */
  dawn: {
    // Top of the sky (index 1) down to the horizon (index 4); index 0 is
    // the sun's glow.
    sky: [T.card, mix(T.cream, T.peach, 0.45), T.peach, mix(T.peach, T.accent, 0.45), mix(T.peach, T.accent, 0.78)],
    // The sun is warm on its pale glow, like the hero's day sun.
    sun: { core: mix(T.peach, T.accent, 0.7), rim: mix(T.peach, T.accent, 0.4), halo: T.peach },
    cloud: { lit: T.card, body: mix(T.cream, T.peach, 0.35), under: HERO.roseLight, shade: HERO.rose, deep: mix(HERO.rose, HERO.plum, 0.45) },
    ground: [mix(HERO.rose, HERO.plum, 0.35), mix(HERO.rose, HERO.plum, 0.6), HERO.plum, HERO.plumDeep],
    glint: mix(T.peach, T.accent, 0.3),
    // What quiet mixes toward.
    paper: T.card,
  },
}

/* ------------------------------------------------------------ helpers */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)]

function hash(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** Smooth value noise, 0 to 1. */
function noise(x, y, seed) {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0
  const s = (t) => t * t * (3 - 2 * t)
  const a = hash(x0, y0, seed)
  const b = hash(x0 + 1, y0, seed)
  const c = hash(x0, y0 + 1, seed)
  const d = hash(x0 + 1, y0 + 1, seed)
  const u = s(fx)
  const v = s(fy)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

/** A ramp step at position p (0 to n - 1), dithered between neighbours. */
function step(colours, p, x, y, dither) {
  const q = Math.min(colours.length - 1, Math.max(0, p))
  const i = Math.floor(q)
  const threshold = 0.5 + (bayer(x, y) - 0.5) * dither
  return colours[Math.min(colours.length - 1, q - i > threshold ? i + 1 : i)]
}

function jitter(c, x, y, amount, seed) {
  const k = 1 + (hash(x, y, seed + 7) - 0.5) * amount * 2
  const [r, g, b] = rgb(c).map((v) => Math.min(255, Math.round(v * k)))
  return (r << 16) | (g << 8) | b
}

/* -------------------------------------------------------------- sky */

export function sky(options = {}) {
  const {
    palette = 'dawn',
    seed = 1,
    width = 1600,
    height = 1000,
    cell = 7,
    time = 0.2,
    clouds = 0.55,
    dither = 1,
    quiet = 0,
    calm = [],
    ground = 0.1,
  } = options
  const P = PALETTES[palette]
  if (!P) throw new Error(`pixel-sky: no palette "${palette}"`)
  const cols = Math.ceil(width / cell)
  const rows = Math.ceil(height / cell)
  const sunX = (options.sun?.[0] ?? 0.72) * cols
  const groundTop = rows * (1 - ground)
  const sunY = options.sun?.[1] !== undefined ? options.sun[1] * rows : groundTop - rows * (0.06 + time * 0.5)
  const sunR = Math.max(4, Math.round(cols * 0.028))
  // How far up the warm light climbs: just after sunrise it hugs the horizon.
  const warmth = 0.35 + time * 0.5

  /** 1 inside a calm zone, easing to 0 over `ease` cells outside it. */
  const inCalm = (x, y, ease = 6) => {
    let k = 0
    for (const [cx, cy, cw, ch] of calm) {
      const x0 = cx * cols
      const y0 = cy * rows
      const x1 = x0 + cw * cols
      const y1 = y0 + ch * rows
      const dx = Math.max(x0 - x, 0, x - x1)
      const dy = Math.max(y0 - y, 0, y - y1)
      k = Math.max(k, 1 - Math.min(1, Math.hypot(dx, dy) / ease))
    }
    return k
  }

  // The ground's skyline: two layers of low, rolling hills, flattened in
  // the calm zones and when quiet.
  const hill = (x, s, amp) => noise(x / 38, 0.5, seed * 13 + s) * amp + noise(x / 11, 1.5, seed * 13 + s + 1) * amp * 0.35
  const far = new Float32Array(cols)
  const near = new Float32Array(cols)
  for (let x = 0; x < cols; x++) {
    const flat = Math.max(inCalm(x, rows - 1, cols * 0.18), quiet * 0.7)
    far[x] = groundTop - 2 - hill(x, 1, rows * ground * 0.9) * (1 - flat * 0.8)
    near[x] = groundTop + rows * ground * 0.35 - hill(x, 2, rows * ground * 0.55) * (1 - flat * 0.8)
  }

  // Clouds: flat-bottomed heaps of round lumps, wider than tall, placed by
  // the seed. A heap that would touch a calm zone (or the sun) is dropped.
  const heaps = []
  const wanted = Math.round((3 + clouds * 12) * (1 - quiet * 0.6))
  for (let k = 0, tries = 0; heaps.length < wanted && tries < 400; tries++, k++) {
    const r = (n) => hash(k, n, seed * 31 + 5)
    const w = Math.round(cols * (0.08 + r(1) * 0.14))
    const base = Math.round(groundTop * (0.18 + r(2) * 0.62))
    const x0 = Math.round(r(3) * (cols + w * 0.6) - w * 0.3)
    const lumps = []
    const n = 3 + Math.floor(r(4) * 4)
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) / n
      const lr = w * (0.1 + 0.14 * Math.sin(u * Math.PI) + hash(k, j, seed + 41) * 0.06)
      lumps.push([x0 + u * w, base - lr * 0.35, lr])
    }
    const top = Math.min(...lumps.map(([, cy, lr]) => cy - lr))
    const box = [x0 - 2, top - 2, x0 + w + 2, base + 1]
    let clash = false
    for (let y = box[1]; y <= box[3] && !clash; y += 2) for (let x = box[0]; x <= box[2] && !clash; x += 2) if (inCalm(x, y) > 0) clash = true
    if (Math.hypot(Math.max(box[0] - sunX, 0, sunX - box[2]), Math.max(box[1] - sunY, 0, sunY - box[3])) < sunR + 4) clash = true
    if (heaps.some((h) => !(box[2] < h.box[0] - 4 || box[0] > h.box[2] + 4 || box[3] < h.box[1] - 3 || box[1] > h.box[3] + 3))) clash = true
    if (!clash) heaps.push({ lumps, base, top, box, cx: x0 + w / 2 })
  }
  /** How far inside a heap a cell is: 0 outside, rising inward; and the heap. */
  const cloudAt = (x, y) => {
    for (const h of heaps) {
      if (x < h.box[0] || x > h.box[2] || y < h.box[1] || y > h.box[3]) continue
      if (y > h.base) continue
      let m = 0
      for (const [cx, cy, lr] of h.lumps) m = Math.max(m, 1 - Math.hypot((x - cx) / 1.25, y - cy) / lr)
      if (m > 0) return [m, h]
    }
    return [0, null]
  }

  const grid = new Int32Array(cols * rows)
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x
      // Sky: 1 at the top to 4 at the horizon, warm light climbing by
      // `warmth`; the sun's glow pulls toward 0 (its own pale step).
      const t = y / groundTop
      let p = 1 + 3 * Math.pow(Math.min(1, t), 1 / warmth) * 0.98
      const d = Math.hypot((x - sunX) * 0.7, y - sunY)
      const glow = Math.max(0, 1 - d / (cols * 0.32))
      p -= glow * glow * 2.4
      let c = step(P.sky, p, x, y, dither)

      // Clouds: a dithered, soft edge; lit on top and on the side facing
      // the sun, rose underneath, a plum line along the flat bottom.
      const [m, heap] = cloudAt(x, y)
      const edge = 0.12 + (bayer(x, y) - 0.5) * 0.2 * dither
      if (heap && m > edge) {
        const fromBase = heap.base - y
        const height = heap.base - heap.top
        const up = fromBase / Math.max(1, height)
        const towardSun = (x - heap.cx) * Math.sign(sunX - heap.cx) / Math.max(1, heap.box[2] - heap.box[0])
        if (fromBase < 1) c = P.cloud.deep
        else if (fromBase < 2.5) c = P.cloud.shade
        else c = step([P.cloud.lit, P.cloud.body, P.cloud.under], (1 - up) * 2.2 - towardSun * 1.4 - (m > 0.45 ? 0 : 0.3), x, y, dither)
      }

      // The sun: a pale disc with a soft, broken halo; never in a calm zone.
      if (inCalm(x, y) < 0.5) {
        const ds = Math.hypot(x - sunX, y - sunY)
        if (ds <= sunR) c = P.sun.core
        else if (ds <= sunR + 1) c = P.sun.rim
        else if (ds <= sunR + 2.6 && hash(x, y, seed + 6) > 0.45 && !heap) c = P.sun.halo
      }

      // Ground: far hills, then near ones, shaded down their ramps.
      if (y >= far[x]) {
        const depth = (y - far[x]) / Math.max(1, rows - far[x])
        c = step(P.ground, depth * 1.6, x, y, dither)
        // A rim of warm light along the far skyline, where the sun reaches.
        if (y - far[x] < 1 && glow > 0.15) c = P.glint
      }
      if (y >= near[x]) {
        const depth = (y - near[x]) / Math.max(1, rows - near[x])
        c = step(P.ground, 1.6 + depth * 1.4, x, y, dither)
        // Small details (tufts) only away from the calm zones and when not quiet.
        if (quiet < 0.5 && inCalm(x, y) < 0.2 && y - near[x] < 1 && hash(x, 0, seed + 9) > 0.86) c = P.ground[3]
      }

      grid[i] = jitter(c, x, y, 0.012, seed)
    }
  }

  // Out to pixels: each cell a square of `cell` px, quieted if asked.
  const data = Buffer.alloc(width * height * 3)
  const fade = quiet * 0.55
  for (let py = 0; py < height; py++) {
    const y = Math.floor(py / cell)
    for (let px = 0; px < width; px++) {
      const x = Math.floor(px / cell)
      let c = grid[y * cols + x]
      if (fade) c = mix(c, P.paper, fade)
      const o = (py * width + px) * 3
      data[o] = (c >> 16) & 255
      data[o + 1] = (c >> 8) & 255
      data[o + 2] = c & 255
    }
  }
  return { data, width, height }
}

/** The sky as WebP (sharp), q85 unless given. */
export async function skyWebp(options = {}, quality = 85) {
  const { default: sharp } = await import('sharp')
  const { data, width, height } = sky(options)
  return sharp(data, { raw: { width, height, channels: 3 } }).webp({ quality }).toBuffer()
}

/* ------------------------------------------------------- command line */

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const opts = { calm: [] }
  let out = 'sky.webp'
  const nums = (v) => v.split(',').map(Number)
  for (let k = 0; k < args.length; k += 2) {
    const [key, v] = [args[k].replace(/^--/, ''), args[k + 1]]
    if (key === 'out') out = v
    else if (key === 'palette') opts.palette = v
    else if (key === 'sun') opts.sun = nums(v)
    else if (key === 'calm') opts.calm.push(nums(v))
    else if (key === 'clouds' || key === 'dither' || key === 'quiet' || key === 'time' || key === 'ground' || key === 'seed' || key === 'width' || key === 'height' || key === 'cell') opts[key] = Number(v)
    else throw new Error(`pixel-sky: unknown option --${key}`)
  }
  writeFileSync(out, await skyWebp(opts))
  console.log(`pixel-sky: ${out}`)
}
