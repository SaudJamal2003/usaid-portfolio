/* Pixel skies for the case study images: a seeded generator in the hero
   band's pixel language (components/default/pixel/scenes.ts). The sky is a
   grid of square cells, filled from short colour ramps with ordered (4x4
   Bayer) dithering between steps and a faint per-cell variation in
   brightness, so gradients read as mosaic tiles; clouds are soft, flat-
   bottomed heaps with dithered edges and a deeper shade underneath; a
   strip of pixel ground sits at the bottom.

   Palettes are built from the site's tokens (src/index.css) plus the hero
   scenes' own artwork colours, so nothing here introduces a new colour of
   its own. "dawn" is Dayframe's; the home grid's other cards each have
   their own (scripts/card-skies.mjs), built the same way.

   As a module:
     import { sky } from './pixel-sky.mjs'
     const { data, width, height } = sky({ palette: 'dawn', seed: 1, height: 1000 })
     // data: raw RGB bytes, width x height

   From the command line (writes WebP, 1600 wide unless --width):
     node scripts/pixel-sky.mjs --out sky.webp --seed 1 --height 1000 \
       --sun 0.74,0.7 --clouds 0.55 --dither 1 --time 0.2 --quiet 0 \
       --calm 0,0.8,0.4,0.2 --calm 0,0,0.3,0.12

   Parameters (all optional):
     palette  name in PALETTES ('dawn', 'tealMorning', 'violetDusk',
              'goldenHour', 'noon', 'monsoon', 'twilight', 'sandHaze')
     seed     integer; the same seed gives the same sky
     width, height  output size in px (1600 x 1000)
     cell     cell size in px (7: about the hero's 5px cells once a
              1600px image is shown about 1120px wide)
     time     0 to 1, time of day: low is just after sunrise (a thin warm
              band at the horizon, the sun low), higher lifts the warm
              light up the sky and the sun with it
     sun      [x, y] as fractions of the image; y is the sun's centre.
              Leave y out to take it from time. false: no sun (overcast)
     stars    0 to 1, pixel stars in the upper sky (the palette's stars)
     rain     0 to 1, soft slanted rain streaks (the palette's rain)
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

/* More of the hero scenes' artwork colours (components/default/pixel/
   scenes.ts), named by scene and part, for the home grid's palettes. None
   is new to the site: each is used in a hero scene. */
const S = Object.fromEntries(
  Object.entries({
    // Meadow, day: sky, sun, clouds, meadow greens, trees, water, lights.
    meadowSky: '#f7fbff', meadowSky2: '#eef5fe', meadowSky3: '#e2edfc', meadowSky4: '#d7e6fa',
    sunDay: '#ff9b63', sunDayRim: '#ffbb93', sunDayHalo: '#ffe9da',
    cloudDay: '#ffffff', cloudDay2: '#eef3fb', cloudDay3: '#eef1fa',
    meadow1: '#b4e5cd', meadow2: '#9cdbbf', meadow3: '#86d0ae', meadow4: '#72c49e', meadow5: '#62b892',
    grass: '#57ab85', tree: '#469a75', treeDeep: '#2f7a5c',
    water: '#f2f8fc', water2: '#dfeef7', far: '#a5b3e7', near: '#7085cf',
    kiteTeal: '#3fb8af', kiteYellow: '#ffd166', tankBlue: '#3e7cc4', lightYellow: '#ffe58a',
    // Seafront, dusk: lilac to peach sky, low red sun, sand, palms.
    duskSky1: '#9aa6d8', duskSky2: '#b4b3dd', duskSky3: '#d4bcd8', duskSky4: '#f0c3bc', duskSky5: '#f9b08c', duskSky6: '#fcc595',
    duskSun: '#ff7f4f', duskSunRim: '#ffa071', duskSunHalo: '#fbd2b4',
    sea: '#727fb2', ship: '#5a5a86', palm: '#4a3a55',
    sand1: '#eac39f', sand2: '#efcda9', sand3: '#f2d5b4', sand4: '#f0d0ab', wet: '#c7a58f',
    camel: '#7b5a48', camelDeep: '#5e4436', camelSaddle: '#e46a3c',
    starWarm: '#fff5e8', starLilac: '#e8d9f0',
    // Seafront, night: indigo sky, moon, clouds, city.
    night1: '#0b1030', night2: '#121944', night3: '#1b2357', night4: '#28306a', night5: '#3a3c78', night6: '#4a4683',
    moon: '#f1ead6', moonRim: '#d7cfb6', moonHalo: '#2b3060', nightCloud: '#262c5a', nightCloud2: '#20264f',
    nightCity: '#1a1f40', nightCity2: '#161a36', nightPalm: '#0d1124', nightPalm2: '#0c1022', starBlue: '#e8ecff', starBlue2: '#aab4e8',
    // Rooftops, day: warm walls and stone.
    wallPeach: '#f2dcc8', wallSand: '#e9d0b9', wallCream: '#f4e7cb', stone1: '#ecdcc2', stone2: '#dccaa9', stone3: '#c8b28d', windowTaupe: '#a29683',
    paperWarm: '#fffaf0', lit: '#ffcf7a', litWarm: '#ffc56b', tent: '#ffb45c', windowGold: '#ffd7a0', faceGold: '#fff1c2',
    // Street, rain: slate sky, clouds, road, lamp, rain.
    rainSky1: '#c3c9d6', rainSky2: '#b7bfce', rainSky3: '#acb5c6', rainSky4: '#b4bccb', rainCloud: '#9ea8bb', rainCloud2: '#8f9ab0',
    rainBack: '#c9cbd6', road1: '#8b93a2', road2: '#7c8493', road3: '#767e8d', bird: '#5b6275', lamp: '#4f5566', lampLight: '#e9edf3',
    rain: '#eef3fa', wallGrey: '#d8dde6',
  }).map(([k, v]) => [k, hex(v)]),
)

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

  /* The home grid's cards. Each: a time of day and a mood, from the scenes. */

  /* Oro patient: a cool teal morning. Teal at the top easing to pale water at
     the horizon, a soft morning sun, white clouds with mint undersides,
     meadow-green hills. */
  tealMorning: {
    sky: [S.water, mix(S.kiteTeal, S.water2, 0.42), mix(S.kiteTeal, S.water2, 0.62), S.water2, mix(S.water, S.sunDayHalo, 0.5)],
    sun: { core: S.sunDayRim, rim: S.sunDayHalo, halo: S.water },
    cloud: { lit: S.cloudDay, body: S.water, under: S.water2, shade: S.meadow2, deep: mix(S.kiteTeal, S.near, 0.45) },
    ground: [S.meadow3, S.meadow5, S.tree, S.treeDeep],
    glint: S.sunDayHalo,
    stars: [S.cloudDay, S.water2],
    paper: S.water,
  },

  /* Talent Forge: violet dusk. Plum and lilac above, rose at the horizon, a
     low red sun, rose clouds with plum undersides, plum hills. */
  violetDusk: {
    sky: [S.duskSunHalo, mix(HERO.plum, S.duskSky1, 0.4), S.duskSky2, S.duskSky3, S.duskSky4],
    sun: { core: S.duskSun, rim: S.duskSunRim, halo: S.duskSunHalo },
    cloud: { lit: HERO.roseLight, body: HERO.rose, under: S.duskSky3, shade: HERO.plum, deep: HERO.plumDeep },
    ground: [HERO.plumDeep, S.ship, S.palm, mix(S.palm, S.nightCity, 0.5)],
    glint: S.duskSunRim,
    stars: [S.starWarm, S.starLilac],
    paper: S.duskSky3,
  },

  /* Shukar Hai: golden hour. Pale gold above deepening to amber at the
     horizon, an orange sun, cream clouds with gold undersides, sand and
     dune-brown hills. */
  goldenHour: {
    sky: [S.faceGold, mix(S.wallCream, S.faceGold, 0.5), S.windowGold, S.litWarm, S.tent],
    sun: { core: S.sunDay, rim: S.sunDayRim, halo: S.faceGold },
    cloud: { lit: S.paperWarm, body: S.faceGold, under: S.windowGold, shade: S.duskSky5, deep: S.wet },
    ground: [S.sand1, S.wet, S.camel, S.camelDeep],
    glint: S.faceGold,
    stars: [S.paperWarm, S.faceGold],
    paper: S.wallCream,
  },

  /* CricPR: bright noon. A clear blue sky paling to the horizon, a high
     yellow sun, a few white clouds, green hills. */
  noon: {
    sky: [mix(S.tankBlue, S.meadowSky4, 0.82), mix(S.tankBlue, S.meadowSky4, 0.5), mix(S.tankBlue, S.meadowSky4, 0.68), S.meadowSky4, S.meadowSky2],
    sun: { core: S.kiteYellow, rim: S.lightYellow, halo: S.meadowSky },
    cloud: { lit: S.cloudDay, body: S.meadowSky, under: S.cloudDay2, shade: S.meadowSky4, deep: mix(S.tankBlue, S.meadowSky4, 0.6) },
    ground: [S.meadow4, S.grass, S.tree, S.treeDeep],
    glint: S.lightYellow,
    stars: [S.cloudDay, S.meadowSky4],
    paper: S.meadowSky,
  },

  /* ByteCorp: slate monsoon. Low slate sky, no sun, heavy clouds in rain
     greys, soft rain, a slate-grey ground. */
  monsoon: {
    sky: [S.rainBack, mix(S.rainCloud2, S.road3, 0.45), S.rainSky3, S.rainSky2, S.rainSky1],
    sun: { core: S.rainBack, rim: S.rainBack, halo: S.rainBack },
    cloud: { lit: S.wallGrey, body: S.rainSky1, under: S.rainCloud, shade: S.rainCloud2, deep: S.road3 },
    ground: [S.road1, S.road2, S.bird, S.lamp],
    glint: S.rainSky1,
    rain: S.rain,
    stars: [S.lampLight, S.rain],
    paper: S.rainSky1,
  },

  /* Physics with Talha: indigo twilight. Deep indigo above, violet at the
     horizon, a pale moon, a few pixel stars, dark clouds, night hills. */
  twilight: {
    sky: [S.night4, S.night2, S.night3, S.night4, mix(S.night6, S.duskSky3, 0.25)],
    sun: { core: S.moon, rim: S.moonRim, halo: S.moonHalo },
    cloud: { lit: S.night5, body: S.night4, under: S.nightCloud, shade: S.nightCloud2, deep: S.nightCity2 },
    ground: [S.nightCity, S.nightCity2, S.nightPalm, S.nightPalm2],
    glint: S.night6,
    stars: [S.starBlue, S.starBlue2],
    paper: S.night3,
  },

  /* Karocar: sandy evening haze. Lilac haze above, warm sand towards the
     horizon, a low hazy sun, sand-coloured clouds, dunes. */
  sandHaze: {
    sky: [S.sand3, mix(S.duskSky3, S.stone1, 0.45), S.stone1, S.sand2, S.sand1],
    sun: { core: S.camelSaddle, rim: S.sunDay, halo: S.sand3 },
    cloud: { lit: S.wallCream, body: S.stone1, under: S.stone2, shade: S.stone3, deep: S.windowTaupe },
    ground: [S.stone3, S.windowTaupe, S.camel, S.camelDeep],
    glint: S.sand3,
    stars: [S.paperWarm, S.sand3],
    paper: S.wallCream,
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
    stars = 0,
    rain = 0,
  } = options
  const P = PALETTES[palette]
  if (!P) throw new Error(`pixel-sky: no palette "${palette}"`)
  const cols = Math.ceil(width / cell)
  const rows = Math.ceil(height / cell)
  const noSun = options.sun === false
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
    if (!noSun && Math.hypot(Math.max(box[0] - sunX, 0, sunX - box[2]), Math.max(box[1] - sunY, 0, sunY - box[3])) < sunR + 4) clash = true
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
      const glow = noSun ? 0 : Math.max(0, 1 - d / (cols * 0.32))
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

      // Stars: single pale cells in the upper sky, never on a cloud or in a
      // calm zone.
      if (stars && !heap && y < groundTop * 0.6 && inCalm(x, y) < 0.2) {
        const r = hash(x, y, seed + 77)
        if (r > 1 - stars * 0.01 * (1 - y / (groundTop * 0.6))) c = P.stars[r > 1 - stars * 0.0025 ? 0 : 1]
      }

      // Rain: short slanted streaks, sparse and dithered into the sky, not
      // in the calm zones.
      if (rain && P.rain && inCalm(x, y) < 0.3) {
        const lane = Math.floor(x + y * 0.35)
        const seg = Math.floor(y / 4 + hash(lane, 0, seed + 93) * 4)
        if (lane % 3 === 0 && hash(lane, seg, seed + 91) > 1 - rain * 0.32 && bayer(x, y) < 0.75) c = mix(c, P.rain, 0.55)
      }

      // The sun: a pale disc with a soft, broken halo; never in a calm zone.
      if (!noSun && inCalm(x, y) < 0.5) {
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
    else if (key === 'sun') opts.sun = v === 'none' ? false : nums(v)
    else if (key === 'calm') opts.calm.push(nums(v))
    else if (key === 'clouds' || key === 'dither' || key === 'quiet' || key === 'time' || key === 'ground' || key === 'seed' || key === 'stars' || key === 'rain' || key === 'width' || key === 'height' || key === 'cell') opts[key] = Number(v)
    else throw new Error(`pixel-sky: unknown option --${key}`)
  }
  writeFileSync(out, await skyWebp(opts))
  console.log(`pixel-sky: ${out}`)
}
