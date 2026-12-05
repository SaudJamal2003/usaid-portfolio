/* The default hero's pixel scenery, drawn cell by cell.

   Each scene is a 480 x 64 grid of square cells (5px each on screen),
   written as code rather than as an image file. The band shows the middle
   of it, anchored at the bottom: a wider screen sees more cells across,
   never bigger ones, and a shorter band (phones) loses sky from the top.
   Anything a phone must see sits near the centre column (C); `narrow`
   moves the sun or moon in there too.

   Each scene is a still base (cached) and a frame(t) that draws its small
   moving parts over a copy of it, t counting steps of the band's stepped
   frame rate from the start of the scene's hold.

   Fills come from short ramps of colours with ordered dithering between
   steps, and every cell varies a little in brightness, so gradients read
   as mosaic tiles, not as smooth paint. Every scene has a day version
   (light mode) and a night one (dark mode). Original scenes; the reference
   was only for the behaviour.

   The colours are artwork, like the pixels of an image file, not
   interface: the page around the band uses tokens. */

export const COLS = 480
/** The grid's rows: the scene's 64, plus 32 more of sky above them for
    the tallest band (480px). Scenes draw in their own 0 to 63 rows; the
    canvas shifts them down. */
export const ROWS = 96
/** Rows of extra sky above the drawn scene. */
const TOP = 32
/** The scene's own height, in its own rows. */
const H = ROWS - TOP
/** The centre column. At 1280 the band shows C ± 128, at 1440 C ± 144,
    on a phone about C ± 39: anything that must be seen sits inside those. */
const C = COLS / 2

/** One packed 0xRRGGBB per cell, row by row; -1 is an empty cell. */
export type Grid = Int32Array

export const SCENES = ['meadow', 'seafront', 'rooftops', 'monsoon'] as const
export type SceneId = (typeof SCENES)[number]

type Options = { night: boolean; narrow: boolean }

/** A scene ready to play: frame(t) returns the grid at step t. The grid is
    reused, so it is only good until the next call. */
export type Scene = { frame(t: number): Grid }

/** Layers a cell can belong to: moving things are drawn behind or in front
    of what is already there by comparing them. */
const SKY = 0
const LAND = 1
const FRONT = 2

/* --------------------------------------------------------------- helpers */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)

function hash(x: number, y: number, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

const hex = (value: string) => parseInt(value.slice(1), 16)
const hexes = (list: string[]) => list.map(hex)

/** A colour from a ramp at t (0 to 1), dithered between neighbouring steps. */
function ramp(colours: number[], t: number, x: number, y: number) {
  const pos = Math.min(1, Math.max(0, t)) * (colours.length - 1)
  const i = Math.floor(pos)
  const step = pos - i > BAYER[(y % 4) * 4 + (x % 4)] ? i + 1 : i
  return colours[Math.min(colours.length - 1, step)]
}

/** A faint per-cell variation in brightness, so flat areas read as tiles. */
function jitter(rgb: number, x: number, y: number, amount: number) {
  const k = 1 + (hash(x, y, 7) - 0.5) * amount * 2
  const r = Math.min(255, Math.round(((rgb >> 16) & 255) * k))
  const g = Math.min(255, Math.round(((rgb >> 8) & 255) * k))
  const b = Math.min(255, Math.round((rgb & 255) * k))
  return (r << 16) | (g << 8) | b
}

function mix(a: number, b: number, t: number) {
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t)
  return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}

function peaks(x: number, list: [centre: number, height: number][], slope: number) {
  let top = 0
  for (const [c, h] of list) top = Math.max(top, h - Math.abs(x - c) * slope)
  return top
}

/** The grid plus small drawing tools. Writes outside the grid are dropped. */
function canvas(g: Grid = new Int32Array(COLS * ROWS).fill(-1), depth = new Uint8Array(COLS * ROWS)) {
  /** The layer that set() writes as: SKY, LAND or FRONT. */
  let layer = SKY
  /** The deepest layer set() may paint over; FRONT paints over anything. */
  let over = FRONT
  const set = (x: number, y: number, rgb: number) => {
    x = Math.round(x)
    y = Math.round(y)
    y += TOP
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return
    const i = y * COLS + x
    if (depth[i] > over) return
    g[i] = rgb
    depth[i] = Math.max(depth[i], layer)
  }
  const get = (x: number, y: number) => {
    x = Math.round(x)
    y = Math.round(y)
    y += TOP
    return x >= 0 && x < COLS && y >= 0 && y < ROWS ? g[y * COLS + x] : -1
  }
  const rect = (x0: number, y0: number, w: number, h: number, rgb: number | ((x: number, y: number) => number)) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, typeof rgb === 'number' ? rgb : rgb(x, y))
  }
  const disc = (cx: number, cy: number, r: number, rgb: number | ((x: number, y: number, d: number) => number)) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) {
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const d = Math.hypot(x - cx, y - cy)
        if (d <= r) set(x, y, typeof rgb === 'number' ? rgb : rgb(x, y, d))
      }
    }
  }
  /** A gradient of rows from the very top (the extra sky included) down to
      y1; t runs 0 to 1 down it, but the scene's own rows keep the colours
      they had without the extra sky, which takes the first step. */
  const sky = (colours: number[], y1: number, amount = 0.012) => {
    for (let y = -TOP; y < y1; y++) {
      const t = y < 0 ? 0 : y / (y1 - 1)
      for (let x = 0; x < COLS; x++) set(x, y, jitter(ramp(colours, t, x, y + TOP), x, y + TOP, amount))
    }
  }
  /** A ridge: from top(x) down to `bottom`, shaded down a ramp. */
  const ridge = (top: (x: number) => number, colours: number[], bottom: number) => {
    for (let x = 0; x < COLS; x++) {
      const t0 = Math.round(top(x))
      for (let y = Math.max(0, t0); y < bottom; y++) set(x, y, jitter(ramp(colours, (y - t0) / Math.max(1, bottom - t0), x, y), x, y, 0.03))
    }
  }
  return {
    g,
    depth,
    set,
    get,
    rect,
    disc,
    sky,
    ridge,
    /** Write as `as`, only over cells no deeper than `onto`. */
    paint(as: number, onto = FRONT) {
      layer = as
      over = onto
    },
    /** Places stars() put, for the frames to twinkle. */
    stars: [] as number[],
  }
}

type Canvas = ReturnType<typeof canvas>

/** Stars: single pale cells, more of them higher up. */
function stars(cv: Canvas, until: number, colours: number[], density = 0.016) {
  for (let y = -TOP; y < until; y++) {
    for (let x = 0; x < COLS; x++) {
      if (hash(x, y + TOP, 11) < density * Math.min(1, 1 - y / until)) {
        cv.set(x, y, colours[hash(x, y, 12) > 0.7 ? 0 : 1])
        cv.stars.push(x, y)
      }
    }
  }
}

/** A sun (or moon) with a soft, broken halo. */
function sun(cv: Canvas, cx: number, cy: number, r: number, core: number, rim: number, halo: number, crater?: number) {
  cv.disc(cx, cy, r + 2.4, (x, y, d) => (d > r + 1 && hash(x, y, 6) > 0.45 ? halo : cv.get(x, y)))
  cv.disc(cx, cy, r + 1, rim)
  cv.disc(cx, cy, r, (x, y) => (crater !== undefined && hash(x, y, 5) > 0.8 ? crater : core))
}

/** A soft cloud: a flat-bottomed heap of rounded lumps. */
function cloud(cv: Canvas, x0: number, y0: number, w: number, top: number, under: number) {
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1)
    const h = Math.round(1 + 2.4 * Math.sin(u * Math.PI) + Math.sin(u * Math.PI * 3 + x0) * 0.8)
    for (let k = 0; k < h; k++) cv.set(x0 + x, y0 - k, k === 0 ? under : top)
  }
}

const KITE = [
  [0, -2],
  [-1, -1],
  [0, -1],
  [1, -1],
  [-2, 0],
  [-1, 0],
  [0, 0],
  [1, 0],
  [2, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
  [0, 2],
]

/** A diamond kite with a ragged tail. */
function kite(cv: Canvas, cx: number, cy: number, body: number, tail: number, t = 0) {
  for (const [dx, dy] of KITE) cv.set(cx + dx, cy + dy, body)
  for (let k = 1; k <= 5; k++) cv.set(cx + Math.round(Math.sin(k * 1.3 + Math.floor(t / 2) * 0.9)), cy + 2 + k, tail)
}

/** A scene from its still base and the moving parts drawn over it. */
function animated(base: Canvas, draw: (cv: Canvas, t: number) => void, starColours?: number[]): Scene {
  const cv = canvas(new Int32Array(COLS * ROWS), new Uint8Array(COLS * ROWS))
  cv.stars = base.stars
  return {
    frame(t) {
      cv.g.set(base.g)
      cv.depth.set(base.depth)
      if (starColours) twinkle(cv, t, starColours)
      cv.paint(FRONT)
      draw(cv, t)
      cv.paint(FRONT)
      return cv.g
    },
  }
}

/** Stars blink: a few at a time swap to the other star colour. */
function twinkle(cv: Canvas, t: number, colours: number[]) {
  const list = cv.stars
  const tick = Math.floor(t / 2)
  cv.paint(SKY, SKY)
  for (let k = 0; k < list.length; k += 2) {
    if (hash(k, tick, 15) > 0.88) {
      const x = list[k]
      const y = list[k + 1]
      cv.set(x, y, cv.get(x, y) === colours[0] ? colours[1] : colours[0])
    }
  }
}

/** Clouds drifting right, one cell every `every` steps, behind everything
    but the sky; they wrap round the width. */
function drift(cv: Canvas, t: number, list: number[][], top: number, under: number, every = 12) {
  cv.paint(SKY, SKY)
  const shift = Math.floor(t / every)
  for (const [x, y, w] of list) cloud(cv, ((x + shift + 40) % (COLS + 40)) - 40, y, w, top, under)
  cv.paint(FRONT)
}

/** A bird: a small V whose wings go up and down. */
function bird(cv: Canvas, x: number, y: number, up: boolean, rgb: number) {
  cv.set(x + 1, y, rgb)
  cv.set(x, y + (up ? -1 : 0), rgb)
  cv.set(x + 2, y + (up ? -1 : 0), rgb)
}

/* ----------------------------------------- scene 1: meadow and mountains */

const MEADOW = {
  day: {
    sky: ['#ffffff', '#fdfdff', '#f7f8fe', '#f3f3fb', '#f6eef1'],
    sun: ['#ff9b63', '#ffbb93', '#ffe6d6'],
    cloud: ['#ffffff', '#eef1fa'],
    far: ['#f1e0e4', '#dfe4f7', '#ced6f2', '#bdc8ee', '#afbcea', '#a5b3e7'],
    near: ['#a1b1e7', '#8e9fdf', '#7d90d7', '#7085cf'],
    trees: ['#469a75', '#2f7a5c'],
    water: ['#f2f8fc', '#dfeef7'],
    meadow: ['#b4e5cd', '#9cdbbf', '#86d0ae', '#72c49e', '#62b892'],
    grass: '#57ab85',
    flowers: ['#ff8e63', '#f6a2b6', '#ffffff', '#ffd166'],
    tent: ['#ff8e63', '#e0703f'],
    lights: ['#ffe58a', '#e8ecff', '#aab4e8'],
  },
  night: {
    sky: ['#0d1230', '#131a3c', '#1a234b', '#232e5e', '#2d3a70'],
    sun: ['#f3ead2', '#d8ceb3', '#26305c'],
    cloud: ['#2a3463', '#232c57'],
    far: ['#404c86', '#3a4680', '#343f75', '#2d3768', '#262f5c'],
    near: ['#232b56', '#1e254a', '#1a2042', '#161b39'],
    trees: ['#12352d', '#0d2a23'],
    water: ['#33437a', '#2a3868'],
    meadow: ['#183d3b', '#153636', '#133030', '#112a2b', '#0f2526'],
    grass: '#1f4c46',
    flowers: ['#7c4b3d', '#6b4b5c', '#8a8fa8', '#7d6a3c'],
    tent: ['#ffb45c', '#c9783a'],
    lights: ['#ffe58a', '#e8ecff', '#aab4e8'],
  },
}

function meadow({ night, narrow }: Options): Scene {
  const p = night ? MEADOW.night : MEADOW.day
  const cv = canvas()
  const HORIZON = 47
  cv.sky(hexes(p.sky), 44)
  if (night) stars(cv, 34, hexes(p.lights.slice(1)))
  const [sx, sy] = narrow ? [C + 20, 25] : [C - 95, 15]
  sun(cv, sx, sy, 5.5, hex(p.sun[0]), hex(p.sun[night ? 0 : 1]), hex(p.sun[2]), night ? hex(p.sun[1]) : undefined)
  const clouds = [
    [C - 50, 12, 22],
    [C + 50, 19, 30],
    [C + 110, 10, 18],
    [C - 125, 22, 26],
    [C + 180, 15, 24],
  ]
  cv.paint(LAND)
  const far = (x: number) =>
    Math.max(
      12,
      36 -
        4 * Math.sin(x * 0.019 + 0.5) -
        2.6 * Math.sin(x * 0.055 + 1.3) -
        peaks(x, [[C - 190, 13], [C - 120, 16], [C - 40, 12], [C + 30, 17], [C + 110, 14], [C + 190, 16]], 0.42),
    )
  const near = (x: number) =>
    41 - 2 * Math.sin(x * 0.037 + 2) - 1.4 * Math.sin(x * 0.09) - peaks(x, [[C - 150, 8], [C - 70, 9], [C + 70, 7], [C + 150, 9]], 0.5)
  cv.ridge(far, hexes(p.far), HORIZON)
  cv.ridge(near, hexes(p.near), HORIZON)

  const meadowRamp = hexes(p.meadow)
  for (let x = 0; x < COLS; x++) {
    for (let y = HORIZON; y < H; y++) {
      const lake = y < HORIZON + 2 && ((x > C - 110 && x < C - 30) || (x > C + 60 && x < C + 120))
      let rgb = lake ? hex(p.water[hash(x, y) > 0.5 ? 0 : 1]) : ramp(meadowRamp, (y - HORIZON) / (H - HORIZON - 1), x, y)
      const r = hash(x, y, 3)
      if (!lake && r > 0.88) rgb = hex(p.grass)
      else if (!lake && y > HORIZON + 3 && r < 0.03) rgb = hex(p.flowers[Math.floor(hash(x, y, 4) * p.flowers.length)])
      cv.set(x, y, jitter(rgb, x, y, 0.03))
    }
    // A line of pines along the shore, taller here and there.
    if (hash(x, 1, 9) > 0.4) {
      const tall = 1 + Math.floor(hash(x, 2, 9) * 3.2)
      for (let k = 1; k <= tall; k++) cv.set(x, HORIZON - k, hex(p.trees[k === tall ? 1 : 0]))
    }
  }
  // A small orange tent by the trees: warm by day, lit from inside at night.
  cv.paint(FRONT)
  const tx = C + 26
  for (let k = 0; k < 4; k++) cv.rect(tx - k, HORIZON - 4 + k, 1 + k * 2, 1, hex(p.tent[0]))
  cv.rect(tx, HORIZON - 2, 1, 2, hex(p.tent[1]))

  const base = cv.g
  return animated(
    cv,
    (f, t) => {
      drift(f, t, clouds, hex(p.cloud[0]), hex(p.cloud[1]))
      // Wind across the meadow: a band of grass leaning one cell over,
      // travelling right.
      f.paint(LAND, LAND)
      for (let y = HORIZON; y < H; y++) {
        for (let x = 1; x < COLS; x++) {
          if ((((x + y * 3 - t * 4) % 150) + 150) % 150 < 7) {
            const from = base[(y + TOP) * COLS + x - 1]
            if (from >= 0) f.set(x, y, from)
          }
        }
      }
      f.paint(FRONT)
      if (night) {
        // Fireflies wander a little and blink.
        for (let k = 0; k < 60; k++) {
          if (hash(k, Math.floor(t / 3), 14) < 0.35) continue
          const x = hash(k, 1, 13) * COLS + Math.round(Math.sin(t * 0.12 + k) * 2)
          const y = HORIZON + 2 + hash(k, 2, 13) * 12 + Math.round(Math.sin(t * 0.09 + k * 2))
          f.set(x, y, hex(p.lights[0]))
        }
      } else {
        // Two birds crossing the sky.
        f.paint(SKY, SKY)
        for (const [x0, y0, k] of [
          [C - 150, 20, 0],
          [C - 142, 23, 1],
        ]) {
          bird(f, x0 + Math.floor(t * 0.8), y0 + Math.round(Math.sin(t * 0.2 + k)), (t + k) % 4 < 2, hex(p.near[3]))
        }
      }
    },
    night ? hexes(p.lights.slice(1)) : undefined,
  )
}

/* ------------------------------------- scene 2: the seafront at dusk */

const SEAFRONT = {
  day: {
    sky: ['#9aa6d8', '#b4b3dd', '#d4bcd8', '#f0c3bc', '#f9b08c', '#fcc595'],
    sun: ['#ff7f4f', '#ffa071', '#fbd2b4'],
    cloud: ['#f6c9c2', '#e8aeb4'],
    city: ['#8d86b1', '#7c76a3'],
    window: '#ffd7a0',
    sea: ['#8f8fc3', '#8088bb', '#727fb2', '#6878a9'],
    glint: ['#ffc59e', '#ffe0c8'],
    foam: ['#fbf3ec', '#e9e3ee'],
    sand: ['#eac39f', '#efcda9', '#f2d5b4', '#f0d0ab'],
    wet: '#c7a58f',
    palm: ['#4a3a55', '#3f4f57', '#35444b'],
    camel: ['#7b5a48', '#5e4436', '#e46a3c'],
    kites: ['#ff6f61', '#ffd166', '#3fb8af', '#f47fb3'],
    tail: '#5b4b6b',
    ship: '#5a5a86',
    stars: ['#fff5e8', '#e8d9f0'],
  },
  night: {
    sky: ['#0b1030', '#121944', '#1b2357', '#28306a', '#3a3c78', '#4a4683'],
    sun: ['#f1ead6', '#d7cfb6', '#2b3060'],
    cloud: ['#262c5a', '#20264f'],
    city: ['#1a1f40', '#161a36'],
    window: '#ffcf7a',
    sea: ['#1f2752', '#1b2249', '#171d40', '#141938'],
    glint: ['#c9c6d8', '#f1ead6'],
    foam: ['#4b5080', '#3a3f6c'],
    sand: ['#2c2a45', '#302d49', '#34304d', '#312e4a'],
    wet: '#23223b',
    palm: ['#0d1124', '#0f1428', '#0c1022'],
    camel: ['#1a1726', '#14121e', '#7a4a3a'],
    kites: ['#7a5a6a', '#6a6150', '#3d5d62', '#6a4c63'],
    tail: '#2a2a44',
    ship: '#232850',
    stars: ['#e8ecff', '#aab4e8'],
  },
}

type SeaPalette = typeof SEAFRONT.day

function palm(cv: Canvas, x0: number, base: number, height: number, lean: number, p: SeaPalette, sway = 0) {
  // A trunk two cells wide, curving with its lean, ringed every few cells.
  let x = x0
  for (let k = 0; k < height; k++) {
    x = Math.round(x0 + lean * (k / height) ** 2 * 7)
    const ring = k % 3 === 0 ? hex(p.palm[2]) : hex(p.palm[0])
    cv.set(x, base - k, ring)
    cv.set(x + 1, base - k, hex(p.palm[0]))
  }
  const cx = x + 0.5
  const cy = base - height
  // The crown: fronds fanning out and drooping, two cells thick near the
  // middle, thinning to a tip; two short ones standing up.
  for (const [deg, len] of [
    [196, 11],
    [168, 10],
    [140, 7],
    [344, 11],
    [12, 10],
    [40, 7],
    [244, 4],
    [296, 4],
  ]) {
    const a = ((deg + sway * 7) * Math.PI) / 180
    for (let s = 1; s <= len; s++) {
      const fx = cx + Math.cos(a) * s
      const fy = cy + Math.sin(a) * s + 0.045 * s * s
      cv.set(fx, fy, hex(p.palm[1]))
      if (s > 1 && s < len - 2) cv.set(fx, fy + 1, hex(p.palm[s % 2 ? 1 : 2]))
    }
  }
  cv.rect(Math.round(cx) - 1, cy + 1, 2, 1, hex(p.palm[0]))
}

function camel(cv: Canvas, x0: number, base: number, p: SeaPalette) {
  const body = hex(p.camel[0])
  const dark = hex(p.camel[1])
  // Legs, body with a hump, neck and head, and a bright saddle cloth.
  for (const lx of [1, 3, 8, 10]) cv.rect(x0 + lx, base - 4, 1, 4, dark)
  cv.rect(x0, base - 7, 12, 3, body)
  cv.rect(x0 + 3, base - 9, 5, 2, body)
  cv.rect(x0 + 4, base - 10, 3, 1, body)
  cv.rect(x0 + 11, base - 9, 2, 3, body)
  cv.rect(x0 + 12, base - 11, 2, 2, body)
  cv.rect(x0 + 13, base - 11, 2, 1, dark)
  cv.rect(x0 + 3, base - 7, 5, 1, hex(p.camel[2]))
}

function seafront({ night, narrow }: Options): Scene {
  const p = night ? SEAFRONT.night : SEAFRONT.day
  const cv = canvas()
  const HORIZON = 38
  const SHORE = 47
  cv.sky(hexes(p.sky), HORIZON, 0.015)
  if (night) stars(cv, 30, hexes(p.stars))
  const clouds = [
    [C - 110, 14, 30],
    [C - 10, 10, 24],
    [C + 120, 18, 34],
  ]

  // Dusk: the sun sits on the sea. Night: the moon is up.
  const sx = narrow ? C + 18 : C + 64
  if (night) sun(cv, sx, 18, 4.5, hex(p.sun[0]), hex(p.sun[0]), hex(p.sun[2]), hex(p.sun[1]))
  else sun(cv, sx, HORIZON - 1, 7, hex(p.sun[0]), hex(p.sun[1]), hex(p.sun[2]))

  // The city along the far shore, low on the left.
  cv.paint(LAND)
  for (let x = 0; x < C - 50; x++) {
    const h = 2 + Math.floor(hash(Math.floor(x / 6), 3, 21) * 6)
    for (let k = 1; k <= h; k++) {
      const lit = night && k > 1 && x % 2 === 0 && hash(x, k, 22) > 0.55
      cv.set(x, HORIZON - k, lit ? hex(p.window) : hex(p.city[k === h ? 1 : 0]))
    }
  }

  // The sea, with a path of light under the sun or moon: short glints,
  // thinning toward the shore, that flicker as the frames step.
  const sea = hexes(p.sea)
  const water = (x: number, y: number, t: number) => {
    const rgb = jitter(ramp(sea, Math.min(1, (y - HORIZON) / (SHORE - HORIZON)), x, y), x, y, 0.03)
    const spread = 2 + (y - HORIZON) * 0.9
    const tick = Math.floor(t / 2)
    if (Math.abs(x - sx) < spread && hash(Math.floor((x + tick) / 3), y, 31 + tick) > 0.5 + (y - HORIZON) * 0.035)
      return hex(p.glint[hash(x, y, 32) > 0.6 ? 1 : 0])
    if (hash(Math.floor((x - Math.floor(t / 6)) / 4), y, 33) > 0.93) return mix(rgb, hex(p.foam[1]), 0.35)
    return rgb
  }
  for (let y = HORIZON; y < SHORE; y++) for (let x = 0; x < COLS; x++) cv.set(x, y, water(x, y, 0))

  // Foam, wet sand, dry sand; the waves come and go along the line.
  const sand = hexes(p.sand)
  const shoreline = (x: number, t: number) =>
    SHORE + Math.round(Math.sin(x * 0.07 + t * 0.22) * 0.8 + Math.sin(x * 0.19 - t * 0.11))
  const beach = (x: number, y: number, t: number) => {
    const wave = shoreline(x, t)
    if (y < wave) return water(x, y, t)
    let rgb: number
    if (y === wave) rgb = hex(p.foam[hash(x, y, 41) > 0.3 ? 0 : 1])
    else if (y <= wave + 2) rgb = hex(p.wet)
    else rgb = ramp(sand, (y - wave) / (H - wave), x, y)
    return jitter(rgb, x, y, 0.04)
  }
  for (let x = 0; x < COLS; x++) for (let y = SHORE - 1; y < H; y++) cv.set(x, y, beach(x, y, 0))
  // Footprints in the sand.
  for (let k = 0; k < 40; k++) cv.set(hash(k, 1, 51) * COLS, SHORE + 5 + hash(k, 2, 51) * 10, hex(p.wet))

  const kites = hexes(p.kites)
  return animated(
    cv,
    (f, t) => {
      drift(f, t, clouds, hex(p.cloud[0]), hex(p.cloud[1]))
      // The glints and the waves.
      f.paint(LAND, LAND)
      for (let y = HORIZON; y < SHORE - 2; y++) {
        const spread = 4 + (y - HORIZON)
        for (let x = Math.floor(sx - spread); x <= sx + spread; x++) f.set(x, y, water(x, y, t))
      }
      for (let y = SHORE - 2; y <= SHORE + 4; y++) for (let x = 0; x < COLS; x++) f.set(x, y, beach(x, y, t))
      // A ship on the horizon, inching along.
      const shx = C + 94 + Math.floor(t / 20)
      f.rect(shx, HORIZON - 2, 14, 2, hex(p.ship))
      f.rect(shx + 4, HORIZON - 4, 6, 2, hex(p.ship))
      f.rect(shx + 6, HORIZON - 6, 2, 2, hex(p.ship))
      if (night) f.set(shx + 8, HORIZON - 4, hex(p.window))

      // The palms sway, each to its own beat; the camel waits.
      f.paint(FRONT)
      const sway = (k: number) => Math.round(Math.sin(t * 0.3 + k * 1.9))
      palm(f, C - 112, 58, 30, -1, p, sway(0))
      palm(f, C - 34, 59, 24, 1.2, p, sway(1))
      palm(f, C + 110, 58, 32, 1.4, p, sway(2))
      palm(f, C + 200, 59, 27, -1.2, p, sway(3))
      palm(f, C - 210, 59, 28, 1, p, sway(4))
      camel(f, C - 82, 56, p)

      // Kites over the beach, a Karachi evening, bobbing on the wind.
      for (const [i, x, y] of [
        [0, C - 70, 11],
        [1, C + 8, 22],
        [2, C + 100, 8],
        [3, C - 150, 16],
      ]) {
        if (night && i !== 1) continue
        kite(f, x + Math.round(Math.sin(t * 0.17 + i) * 1.4), y + Math.round(Math.sin(t * 0.33 + i * 2)), kites[i], hex(p.tail), t + i * 3)
      }
    },
    night ? hexes(p.stars) : undefined,
  )
}

/* --------------------- scene 3: rooftops, the clock tower, water tanks */

const ROOFTOPS = {
  day: {
    sky: ['#f7fbff', '#eef5fe', '#e2edfc', '#d7e6fa'],
    sun: ['#ff9b63', '#ffbb93', '#ffe9da'],
    cloud: ['#ffffff', '#eef3fb'],
    far: ['#d5dcec', '#cbd3e6'],
    walls: ['#f2dcc8', '#e9d0b9', '#dfe3ea', '#f4e7cb', '#dcd3e3', '#e8dccd', '#cfe0dc'],
    shade: 0.12,
    window: '#a29683',
    lit: '#a29683',
    stone: ['#ecdcc2', '#dccaa9', '#c8b28d'],
    face: ['#fffaf0', '#3b3b40'],
    tank: ['#2f3542', '#3e7cc4', '#e6e1d8'],
    dish: '#c9ccd2',
    line: ['#ff8e63', '#3fb8af', '#ffd166', '#f6a2b6'],
    bird: '#5b6275',
    stars: ['#e8ecff', '#aab4e8'],
  },
  night: {
    sky: ['#0d1230', '#141b40', '#1c2550', '#26305f'],
    sun: ['#f3ead2', '#d8ceb3', '#26305c'],
    cloud: ['#232b57', '#1d244c'],
    far: ['#1d2346', '#1a203f'],
    walls: ['#262a45', '#2a2d4a', '#23273f', '#2c2c47', '#272942', '#2a2b44', '#243047'],
    shade: 0.18,
    window: '#1b1e33',
    lit: '#ffcf7a',
    stone: ['#4a4560', '#3e3a54', '#332f47'],
    face: ['#fff1c2', '#3b3326'],
    tank: ['#141725', '#1f3557', '#3c3b4a'],
    dish: '#4a4d60',
    line: ['#5a4050', '#2f4c55', '#5a5540', '#4f3d4d'],
    bird: '#3a3f5c',
    stars: ['#e8ecff', '#aab4e8'],
  },
}

function rooftops({ night, narrow }: Options): Scene {
  const p = night ? ROOFTOPS.night : ROOFTOPS.day
  const cv = canvas()
  cv.sky(hexes(p.sky), H)
  if (night) stars(cv, 30, hexes(p.stars))
  const [sx, sy] = narrow ? [C + 26, 24] : [C + 96, 14]
  sun(cv, sx, sy, 4.5, hex(p.sun[0]), hex(p.sun[night ? 0 : 1]), hex(p.sun[2]), night ? hex(p.sun[1]) : undefined)
  const clouds = [
    [C - 110, 14, 30],
    [C - 50, 9, 22],
    [C + 40, 19, 26],
    [C + 170, 12, 24],
  ]
  /** The washing: x, y and colour of each piece, drawn by the frames. */
  const washing: number[] = []

  // A far row of buildings, flat and pale.
  cv.paint(LAND)
  for (let x = 0; x < COLS; x++) {
    const h = 30 + Math.floor(hash(Math.floor(x / 9), 1, 61) * 7)
    for (let y = h; y < H; y++) cv.set(x, y, jitter(hex(p.far[y % 7 === 0 ? 1 : 0]), x, y, 0.02))
  }

  // The near rooftops: blocks of plaster in a few colours, windows in rows,
  // a parapet, and on top the city's water tanks, dishes and washing lines.
  const walls = hexes(p.walls)
  let x = 0
  let i = 0
  while (x < COLS) {
    const w = 14 + Math.floor(hash(i, 2, 62) * 20)
    const top = 37 + Math.floor(hash(i, 3, 62) * 9)
    // Leave the middle for the tower.
    if (x + w > C - 12 && x < C + 12) {
      x = C + 12
      i++
      continue
    }
    const wall = walls[i % walls.length]
    for (let y = top; y < H; y++) {
      for (let k = 0; k < w; k++) {
        const wx = x + k
        let rgb = k === w - 1 ? mix(wall, 0, p.shade) : wall
        if (y === top) rgb = mix(wall, 0, p.shade * 1.4)
        const win = (k - 2) % 5 < 2 && k > 1 && k < w - 2 && (y - top - 3) % 6 < 3 && y > top + 2
        if (win) rgb = night && hash(wx, y, 63) > 0.45 ? hex(p.lit) : hex(p.window)
        cv.set(wx, y, jitter(rgb, wx, y, 0.025))
      }
    }
    const roof = hash(i, 4, 62)
    if (roof < 0.55) {
      // A water tank: black plastic or blue, on a little stand.
      const tx = x + 2 + Math.floor(hash(i, 5, 62) * (w - 8))
      const tank = hex(p.tank[hash(i, 6, 62) > 0.5 ? 0 : 1])
      cv.rect(tx, top - 5, 4, 4, tank)
      cv.rect(tx + 1, top - 6, 2, 1, tank)
      cv.rect(tx, top - 1, 1, 1, hex(p.tank[2]))
      cv.rect(tx + 3, top - 1, 1, 1, hex(p.tank[2]))
    } else if (roof < 0.8) {
      // A dish on a pole.
      const dx = x + 3 + Math.floor(hash(i, 7, 62) * (w - 8))
      cv.rect(dx, top - 2, 1, 2, hex(p.dish))
      cv.rect(dx - 1, top - 4, 3, 1, hex(p.dish))
      cv.set(dx - 2, top - 5, hex(p.dish))
    } else {
      // Washing on a line.
      for (let k = 1; k < w - 1; k++) {
        cv.set(x + k, top - 4, hex(p.dish))
        if (k % 3 === 1) washing.push(x + k, top - 3, hex(p.line[(k + i) % p.line.length]))
      }
    }
    x += w + (hash(i, 8, 62) > 0.7 ? 2 : 0)
    i++
  }

  // The clock tower in the middle: a stone shaft, the clock, a domed top.
  const stone = hexes(p.stone)
  const side = (x0: number, x1: number, xx: number) => (xx === x0 ? stone[1] : xx === x1 ? stone[2] : stone[0])
  cv.rect(C - 11, 40, 22, H - 40, (xx) => side(C - 11, C + 10, xx))
  cv.rect(C - 7, 22, 14, 18, (xx) => side(C - 7, C + 6, xx))
  cv.rect(C - 8, 39, 16, 1, stone[2])
  cv.rect(C - 8, 30, 16, 1, stone[2])
  // Arched windows down the shaft and along the base.
  for (const wy of [33, 36]) for (const wx of [C - 4, C + 2]) cv.rect(wx, wy, 2, 2, hex(night ? p.lit : p.window))
  for (const wx of [C - 8, C - 3, C + 2, C + 6]) cv.rect(wx, 44, 3, 4, hex(night ? p.lit : p.window))
  // The clock face; its hands are drawn by the frames.
  cv.disc(C - 0.5, 25.5, 3.2, hex(p.face[0]))
  // Dome and finial.
  for (let k = 0; k < 6; k++) cv.rect(C - 6 + k, 21 - k, 12 - k * 2, 1, stone[k > 3 ? 2 : 1])
  cv.rect(C - 1, 13, 1, 3, stone[2])

  /** The minute hand's tip, round the clock in eight steps. */
  const HAND = [
    [0, -2],
    [1, -1],
    [2, 0],
    [1, 1],
    [0, 2],
    [-1, 1],
    [-2, 0],
    [-1, -1],
  ]
  return animated(
    cv,
    (f, t) => {
      drift(f, t, clouds, hex(p.cloud[0]), hex(p.cloud[1]), 14)
      // The washing: each piece now and then lifts on the wind.
      f.paint(LAND, LAND)
      for (let k = 0; k < washing.length; k += 3) {
        const [x, y, rgb] = [washing[k], washing[k + 1], washing[k + 2]]
        const lift = hash(k, Math.floor(t / 3), 64) > 0.6
        f.rect(x, y, 2, 1, rgb)
        f.set(lift ? x + 1 : x, y + 1, rgb)
        f.set(lift ? x + 2 : x + 1, y + 1, rgb)
      }
      // The clock: the hour hand still, the minute hand going round.
      f.paint(FRONT)
      const ink = hex(p.face[1])
      f.rect(C - 1, 25, 2, 1, ink)
      const [dx, dy] = HAND[Math.floor(t / 7) % 8]
      f.set(C - 1, 25, ink)
      f.set(C - 1 + Math.sign(dx), 25 + Math.sign(dy), ink)
      f.set(C - 1 + dx, 25 + dy, ink)
      // A few birds cross over the roofs by day.
      if (!night) {
        f.paint(SKY, SKY)
        for (const [x0, y0, k] of [
          [C - 60, 22, 0],
          [C - 54, 20, 1],
          [C - 66, 19, 2],
          [C + 30, 27, 3],
        ]) {
          bird(f, x0 + Math.floor(t * 0.9), y0 + Math.round(Math.sin(t * 0.25 + k)), (t + k) % 4 < 2, hex(p.bird))
        }
      }
    },
    night ? hexes(p.stars) : undefined,
  )
}

/* ------------------------------------------- scene 4: a monsoon street */

const MONSOON = {
  day: {
    sky: ['#c3c9d6', '#b7bfce', '#acb5c6', '#b4bccb'],
    cloud: ['#9ea8bb', '#8f9ab0'],
    back: ['#c9cbd6', '#bfc2cf'],
    walls: ['#e9d8c4', '#d8dde6', '#efd9b8', '#d6cfde', '#e3d3c9'],
    window: '#8c93a4',
    lit: '#8c93a4',
    awning: ['#ff8e63', '#3fb8af', '#ffd166', '#f47fb3'],
    stripe: '#fff7ee',
    road: ['#8b93a2', '#848c9b', '#7c8493', '#767e8d'],
    kerb: '#a8aebb',
    puddle: 0.45,
    lamp: ['#4f5566', '#e9edf3'],
    rickshaw: ['#2f9e6e', '#ffd166', '#2a2f3a', '#d8dde6'],
    umbrella: ['#ff8e63', '#e0703f', '#3a3f4d'],
    rain: '#eef3fa',
  },
  night: {
    sky: ['#141a2c', '#182036', '#1d263f', '#222c46'],
    cloud: ['#232c45', '#2a3450'],
    back: ['#1c2236', '#191e31'],
    walls: ['#2b2d42', '#262a3e', '#2e2c40', '#29293f', '#2c2a3c'],
    window: '#1b1e30',
    lit: '#ffc56b',
    awning: ['#8a4a36', '#2a5a58', '#7d6a3a', '#7a4560'],
    stripe: '#3a3a4e',
    road: ['#1c2130', '#1a1e2c', '#181c29', '#161a26'],
    kerb: '#2a3042',
    puddle: 0.5,
    lamp: ['#2a2f40', '#ffd27a'],
    rickshaw: ['#1f5a44', '#8a7440', '#101320', '#3a3f52'],
    umbrella: ['#c0623e', '#8a4630', '#101320'],
    rain: '#5d6a8c',
  },
}

function monsoon({ night }: Options): Scene {
  const p = night ? MONSOON.night : MONSOON.day
  const cv = canvas()
  const KERB = 48
  cv.sky(hexes(p.sky), H, 0.02)
  cv.paint(LAND)
  // Heavy, low cloud.
  for (let x = 0; x < COLS; x++) {
    const h = Math.round(9 + 3 * Math.sin(x * 0.05) + 2 * Math.sin(x * 0.13 + 1))
    for (let y = 0; y < h; y++) cv.set(x, y, jitter(hex(p.cloud[y > h - 3 ? 1 : 0]), x, y, 0.03))
  }
  // Buildings behind, then a row of shops with awnings.
  for (let x = 0; x < COLS; x++) {
    const h = 22 + Math.floor(hash(Math.floor(x / 11), 1, 71) * 8)
    for (let y = h; y < KERB; y++) cv.set(x, y, jitter(hex(p.back[0]), x, y, 0.02))
  }
  const walls = hexes(p.walls)
  let x = 0
  let i = 0
  while (x < COLS) {
    const w = 18 + Math.floor(hash(i, 2, 72) * 16)
    const top = 30 + Math.floor(hash(i, 3, 72) * 6)
    const wall = walls[i % walls.length]
    for (let y = top; y < KERB; y++) {
      for (let k = 0; k < w; k++) {
        const wx = x + k
        let rgb = k === 0 ? mix(wall, 0, 0.1) : wall
        const upper = y < KERB - 10 && (k - 2) % 5 < 3 && k > 1 && k < w - 2 && (y - top - 2) % 5 < 3 && y > top + 1
        if (upper) rgb = night && hash(wx, y, 73) > 0.5 ? hex(p.lit) : hex(p.window)
        // The shop front: shadowed by day, lit at night.
        if (y >= KERB - 6 && k > 1 && k < w - 2) rgb = night ? mix(hex(p.lit), 0, 0.25 + hash(wx, y, 74) * 0.2) : mix(wall, 0, 0.35)
        cv.set(wx, y, jitter(rgb, wx, y, 0.025))
      }
    }
    // A striped awning over the shop.
    const aw = hex(p.awning[i % p.awning.length])
    for (let k = 0; k < w; k++) {
      cv.set(x + k, KERB - 8, k % 2 ? hex(p.stripe) : aw)
      cv.set(x + k, KERB - 7, aw)
    }
    x += w
    i++
  }

  // The street: wet tarmac with the shops mirrored in long puddles.
  const road = hexes(p.road)
  for (let y = KERB; y < H; y++) {
    for (let xx = 0; xx < COLS; xx++) {
      let rgb = y === KERB ? hex(p.kerb) : ramp(road, (y - KERB) / (H - KERB), xx, y)
      const puddle = y > KERB + 1 && Math.sin(xx * 0.045 + y * 0.6) + Math.sin(xx * 0.017) > 0.9
      if (puddle) {
        const above = cv.get(xx, KERB - 1 - (y - KERB))
        if (above >= 0) rgb = mix(rgb, above, p.puddle)
      }
      cv.set(xx, y, jitter(rgb, xx, y, 0.03))
    }
  }
  // Lamp posts, glowing at night.
  for (const lx of [C - 110, C - 50, C + 60, C + 118]) {
    cv.rect(lx, 32, 1, KERB - 32, hex(p.lamp[0]))
    cv.rect(lx, 32, 3, 1, hex(p.lamp[0]))
    cv.set(lx + 2, 33, hex(p.lamp[1]))
    if (night) {
      cv.disc(lx + 2, 35, 3, (gx, gy) => mix(cv.get(gx, gy), hex(p.lamp[1]), 0.25))
      for (let k = 2; k < 12; k++) cv.set(lx + 2, KERB + k, mix(cv.get(lx + 2, KERB + k), hex(p.lamp[1]), 0.5))
    }
  }

  // A rickshaw in the middle of the street.
  const rx = C - 38
  const [body, roof, tyre, glass] = hexes(p.rickshaw)
  cv.rect(rx + 2, 44, 16, 7, body)
  cv.rect(rx + 1, 40, 17, 2, roof)
  cv.rect(rx + 3, 42, 1, 2, tyre)
  cv.rect(rx + 16, 42, 1, 2, tyre)
  cv.rect(rx + 5, 45, 5, 3, glass)
  cv.rect(rx + 12, 45, 4, 3, glass)
  for (const wx of [rx + 4, rx + 15]) cv.disc(wx, 52, 1.6, tyre)
  if (night) cv.set(rx + 1, 47, hex(p.lamp[1]))

  const [canopy, rim, figure] = hexes(p.umbrella)
  const rain = hex(p.rain)
  return animated(cv, (f, t) => {
    // Someone crossing under an orange umbrella, a step at a time.
    const ux = C + 26 - Math.floor(t / 5)
    const stride = Math.floor(t / 3) % 2
    for (let k = 0; k < 4; k++) f.rect(ux - 3 + k, 40 - k, 7 - k * 2, 1, canopy)
    f.rect(ux - 4, 40, 9, 1, rim)
    f.rect(ux, 41, 1, 2, figure)
    f.rect(ux - 1, 43, 3, 6, figure)
    f.rect(ux - 1 - stride, 49, 1, 3, figure)
    f.rect(ux + 1 + stride - 1, 49, 1, 3, figure)

    // Rain: short slanted streaks falling over everything.
    const span = H + TOP
    for (let k = 0; k < 300; k++) {
      const rx0 = (((hash(k, 1, 81) * COLS - t * 1.5) % COLS) + COLS) % COLS
      const ry0 = ((hash(k, 2, 81) * span + t * 3) % span) - TOP
      for (let s = 0; s < 3; s++) {
        const under = f.get(rx0 - s * 0.5, ry0 + s)
        if (under >= 0) f.set(rx0 - s * 0.5, ry0 + s, mix(under, rain, 0.45))
      }
    }
    // Drops landing in the street.
    for (let k = 0; k < 18; k++) {
      const x = hash(k, t, 82) * COLS
      const y = KERB + 2 + hash(k, t, 83) * (H - KERB - 2)
      const under = f.get(x, y)
      if (under >= 0) {
        f.set(x, y, mix(under, rain, 0.6))
        f.set(x + 1, y, mix(f.get(x + 1, y), rain, 0.3))
        f.set(x - 1, y, mix(f.get(x - 1, y), rain, 0.3))
      }
    }
  })
}

/* ----------------------------------------------------------------- cache */

const DRAW: Record<SceneId, (options: Options) => Scene> = { meadow, seafront, rooftops, monsoon }
const cache = new Map<string, Scene>()

/** A scene, built the first time it is asked for. */
export function scene(id: SceneId, night: boolean, narrow: boolean): Scene {
  const key = `${id}:${night}:${narrow}`
  let made = cache.get(key)
  if (!made) {
    made = DRAW[id]({ night, narrow })
    cache.set(key, made)
  }
  return made
}
