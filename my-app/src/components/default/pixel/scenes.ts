/* The default hero's pixel scenery, drawn cell by cell.

   Each scene is a 160 x 40 grid of square cells, written as code rather
   than as an image file: a sky, ridgelines, a meadow, each filled from a
   short ramp of colours with ordered dithering between steps, so the
   gradients read as mosaic, not as smooth paint. Every scene has a day
   version (light mode) and a night one (dark mode). Original scenes; the
   reference was only for the behaviour.

   The colours here are artwork, like the pixels of an image file, not
   interface: the page around the band uses tokens. */

export const COLS = 160
export const ROWS = 40

/** One packed 0xRRGGBB per cell, row by row; -1 is an empty cell. */
export type Grid = Int32Array

export type SceneId = 'meadow'

/* ------------------------------------------------------------ helpers */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)

function hash(x: number, y: number, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

const hex = (value: string) => parseInt(value.slice(1), 16)

/** A colour from a ramp at t (0 to 1), dithered between neighbouring steps. */
function ramp(colours: number[], t: number, x: number, y: number) {
  const pos = Math.min(1, Math.max(0, t)) * (colours.length - 1)
  const i = Math.floor(pos)
  const step = pos - i > BAYER[(y % 4) * 4 + (x % 4)] ? i + 1 : i
  return colours[Math.min(colours.length - 1, step)]
}

/** A faint per-cell variation in brightness, so flat areas read as tiles. */
function jitter(rgb: number, x: number, y: number, amount = 0.035) {
  const k = 1 + (hash(x, y, 7) - 0.5) * amount * 2
  const r = Math.min(255, Math.round(((rgb >> 16) & 255) * k))
  const g = Math.min(255, Math.round(((rgb >> 8) & 255) * k))
  const b = Math.min(255, Math.round((rgb & 255) * k))
  return (r << 16) | (g << 8) | b
}

function peaks(x: number, list: [centre: number, height: number][], slope: number) {
  let top = 0
  for (const [c, h] of list) top = Math.max(top, h - Math.abs(x - c) * slope)
  return top
}

/* ------------------------------------------------------ scene 1: meadow */

const MEADOW = {
  day: {
    sky: ['#ffffff', '#fdfdff', '#f7f8fe', '#f5f3fa', '#f6eff2'],
    sun: ['#ffa36e', '#ffc29c', '#ffeadd'],
    cloud: ['#ffffff', '#eef2fb'],
    far: ['#f3e1e3', '#dfe4f7', '#ced6f2', '#bdc8ee', '#afbcea', '#a5b3e7'],
    near: ['#a3b3e8', '#8e9fdf', '#7d90d7', '#7085cf'],
    trees: ['#3f8f6e', '#2f7a5c'],
    water: ['#f2f8fc', '#dfeef7'],
    meadow: ['#b4e5cd', '#9cdbbf', '#86d0ae', '#72c49e', '#62b892'],
    grass: '#58ad87',
    flowers: ['#ff8e63', '#f6a2b6', '#ffffff', '#ffd166'],
    tent: ['#ff8e63', '#e0703f'],
    lights: [] as string[],
  },
  night: {
    sky: ['#0d1230', '#131a3c', '#1a234b', '#232e5e', '#2d3a70'],
    sun: ['#f3ead2', '#d8ceb3', '#26305c'],
    cloud: ['#2a3463', '#232c57'],
    far: ['#3d4983', '#343f75', '#2d3768', '#262f5c'],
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

function meadow(night: boolean): Grid {
  const p = night ? MEADOW.night : MEADOW.day
  const c = (list: string[]) => list.map(hex)
  const sky = c(p.sky)
  const far = c(p.far)
  const near = c(p.near)
  const meadowRamp = c(p.meadow)
  const grid: Grid = new Int32Array(COLS * ROWS)
  const HORIZON = 30

  for (let x = 0; x < COLS; x++) {
    const farTop = Math.max(
      6,
      Math.round(22 - 3.5 * Math.sin(x * 0.045 + 0.5) - 2 * Math.sin(x * 0.13 + 1.3) - peaks(x, [[18, 9], [57, 11], [95, 8], [131, 10], [153, 6]], 0.62)),
    )
    const nearTop = Math.round(27 - 1.6 * Math.sin(x * 0.09 + 2) - 1.2 * Math.sin(x * 0.23) - peaks(x, [[36, 6], [77, 7], [116, 5], [146, 6]], 0.7))

    for (let y = 0; y < ROWS; y++) {
      let rgb: number
      if (y >= HORIZON) {
        // The meadow, lighter at the far edge; a pale lake strip on top.
        const lake = y === HORIZON && ((x > 30 && x < 72) || (x > 104 && x < 128))
        rgb = lake ? hex(p.water[hash(x, y) > 0.5 ? 0 : 1]) : ramp(meadowRamp, (y - HORIZON) / (ROWS - HORIZON - 1), x, y)
        const r = hash(x, y, 3)
        if (!lake && r > 0.86) rgb = hex(p.grass)
        else if (!lake && y > HORIZON + 2 && r < 0.035) rgb = hex(p.flowers[Math.floor(hash(x, y, 4) * p.flowers.length)])
      } else if (y >= nearTop) {
        rgb = ramp(near, (y - nearTop) / Math.max(1, HORIZON - nearTop), x, y)
      } else if (y >= farTop) {
        rgb = ramp(far, (y - farTop) / Math.max(1, HORIZON - farTop), x, y)
      } else {
        rgb = ramp(sky, y / 24, x, y)
      }
      // The sky barely varies: near-white tiles would read as grey speckle.
      grid[y * COLS + x] = jitter(rgb, x, y, y < farTop ? 0.01 : 0.035)
    }

    // A line of pines along the shore.
    if (hash(x, 1, 9) > 0.45) {
      const tall = hash(x, 2, 9) > 0.6 ? 2 : 1
      for (let k = 1; k <= tall; k++) grid[(HORIZON - k) * COLS + x] = hex(p.trees[k === tall ? 1 : 0])
    }
  }

  // The sun (or, at night, the moon), with a soft halo, top left.
  const [cx, cy] = [24, 8]
  for (let y = 0; y < 16; y++) {
    for (let x = 14; x < 35; x++) {
      const d = Math.hypot(x - cx, (y - cy) * 1.05)
      if (d < 3.6) grid[y * COLS + x] = hex(p.sun[night && hash(x, y, 5) > 0.78 ? 1 : 0])
      else if (d < 4.6) grid[y * COLS + x] = hex(p.sun[night ? 0 : 1])
      else if (d < 6.2 && hash(x, y, 6) > 0.35 && y < 22) grid[y * COLS + x] = hex(p.sun[2])
    }
  }

  // Two drifting clouds.
  for (const [x0, y0, w] of [
    [52, 5, 12],
    [104, 9, 16],
  ]) {
    for (let x = 0; x < w; x++) {
      const top = Math.round(Math.abs(x - w / 2) / (w / 2) * 1.6)
      for (let y = y0 + top; y <= y0 + 2; y++) grid[y * COLS + x0 + x] = hex(p.cloud[y === y0 + 2 ? 1 : 0])
    }
  }

  // A small orange tent by the trees: warm by day, lit from inside at night.
  for (const [dx, dy, i] of [
    [1, -3, 0],
    [0, -2, 0],
    [1, -2, 1],
    [2, -2, 0],
    [0, -1, 0],
    [1, -1, 1],
    [2, -1, 0],
  ]) {
    grid[(HORIZON + dy) * COLS + 88 + dx] = hex(p.tent[i])
  }

  // Night: stars in the upper sky, fireflies over the grass.
  if (night) {
    for (let y = 0; y < 18; y++) {
      for (let x = 0; x < COLS; x++) {
        const i = y * COLS + x
        if (hash(x, y, 11) > 0.982 && grid[i] === jitter(ramp(sky, y / 24, x, y), x, y, 0.01)) {
          grid[i] = hex(p.lights[hash(x, y, 12) > 0.6 ? 1 : 2])
        }
      }
    }
    for (let k = 0; k < 22; k++) {
      const x = Math.floor(hash(k, 1, 13) * COLS)
      const y = HORIZON + 1 + Math.floor(hash(k, 2, 13) * 7)
      grid[y * COLS + x] = hex(p.lights[0])
    }
  }

  return grid
}

const cache = new Map<string, Grid>()

export function sceneGrid(id: SceneId, night: boolean): Grid {
  const key = `${id}:${night}`
  let grid = cache.get(key)
  if (!grid) {
    grid = meadow(night)
    cache.set(key, grid)
  }
  return grid
}
