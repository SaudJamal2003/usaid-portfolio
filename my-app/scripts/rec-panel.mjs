/* The Recommendations section's backdrop: a calm, low-contrast dawn sky
   (scripts/pixel-sky.mjs) behind the chat card, and the same sky drawn in
   ink for sketch mode.

     node scripts/rec-panel.mjs [--out public/home/recommendations] [--preview <dir>]

   Writes, wide (1600 x 854, the panel's 15:8 at 1280): sky.webp,
   sky-1200.webp, sky-800.webp; tall (800 x 1600, for phones): sky-tall.webp.
   And the same four as sketch*.webp. Each stays under 80 KB (lossless
   where it fits, otherwise the quality steps down). The card covers the
   middle, so the sky keeps its clouds and sun toward the sides. */

import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { inkLevels, sketchSky, sky } from './pixel-sky.mjs'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : fallback
}
const OUT = resolve(arg('out', 'public/home/recommendations'))
const PREVIEW = arg('preview') && resolve(arg('preview'))
const LIMIT = 80 * 1024

/* Nothing busy behind the card: the middle third, top to bottom. */
const WIDE = { width: 1600, height: 854, seed: 23, sun: [0.86, 0.3], time: 0.18, clouds: 0.45, calm: [[0.3, 0, 0.4, 0.9]] }
const TALL = { width: 800, height: 1600, seed: 31, sun: [0.8, 0.07], time: 0.18, clouds: 0.4, calm: [[0.04, 0.12, 0.92, 0.78]] }
const PIXEL = { palette: 'dawn', dither: 1, quiet: 0.55, ground: 0.08 }

async function encode(png, kernel, width) {
  let img = sharp(png).resize(width, null, { kernel })
  let buf = await img.clone().webp({ lossless: true, effort: 6 }).toBuffer()
  let how = 'lossless'
  for (let q = 85; buf.length > LIMIT && q >= 40; q -= 5) {
    buf = await img.clone().webp({ quality: q, effort: 6 }).toBuffer()
    how = `q${q}`
  }
  return { buf, how }
}

mkdirSync(OUT, { recursive: true })
if (PREVIEW) mkdirSync(PREVIEW, { recursive: true })
for (const mode of ['sky', 'sketch']) {
  for (const [shape, opts] of [['wide', WIDE], ['tall', TALL]]) {
    let png
    if (mode === 'sky') {
      const s = sky({ ...PIXEL, ...opts })
      png = await sharp(s.data, { raw: { width: s.width, height: s.height, channels: 3 } }).png().toBuffer()
    } else {
      png = await inkLevels(await sharp(Buffer.from(sketchSky({ palette: 'dawn', ...opts }))).png().toBuffer())
    }
    if (PREVIEW) writeFileSync(join(PREVIEW, `${mode}-${shape}.png`), png)
    const sizes = shape === 'wide' ? [['', 1600], ['-1200', 1200], ['-800', 800]] : [['-tall', 800]]
    const report = []
    for (const [suffix, width] of sizes) {
      // Pixel cells stay crisp (nearest); ink lines resize smoothly and
      // snap back to their levels.
      let src = png
      if (mode === 'sketch' && width !== opts.width) src = await inkLevels(await sharp(png).resize(width, null, { kernel: 'lanczos3' }).png().toBuffer())
      const { buf, how } = await encode(src, mode === 'sky' ? 'nearest' : 'lanczos3', width)
      writeFileSync(join(OUT, `${mode}${suffix}.webp`), buf)
      report.push(`${mode}${suffix}.webp ${how} ${Math.round(buf.length / 1024)} KB`)
    }
    console.log(report.join(', '))
  }
}
