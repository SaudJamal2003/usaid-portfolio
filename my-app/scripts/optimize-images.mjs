/**
 * Writes AVIF and WebP copies next to every PNG or JPEG in
 * public/content/media, at the original size (never upscaled).
 *
 *   npm run images:optimize
 *
 * The snapshot script runs this at its end, so freshly downloaded media is
 * converted too. Pages ask for the copies through src/content/media.ts and
 * keep the original as the fallback. A copy newer than its source is skipped.
 */
import { readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const mediaDir = path.join(root, 'public/content/media')

const FORMATS = [
  // Quality picked by eye on the cover mockups: text in UI screenshots stays
  // crisp, flat colour shows no banding.
  { ext: '.avif', encode: (img) => img.avif({ quality: 58, effort: 6 }) },
  { ext: '.webp', encode: (img) => img.webp({ quality: 82, effort: 5 }) },
]

async function isFresh(source, target) {
  try {
    const [s, t] = await Promise.all([stat(source), stat(target)])
    return t.mtimeMs >= s.mtimeMs
  } catch {
    return false
  }
}

export async function optimizeImages(dir = mediaDir) {
  const files = (await readdir(dir)).filter((name) => /\.(png|jpe?g)$/i.test(name))
  let written = 0
  let before = 0
  let after = 0
  for (const name of files) {
    const source = path.join(dir, name)
    const base = source.replace(/\.(png|jpe?g)$/i, '')
    const sourceSize = (await stat(source)).size
    for (const { ext, encode } of FORMATS) {
      const target = base + ext
      if (!(await isFresh(source, target))) {
        await encode(sharp(source)).toFile(target)
        written++
      }
      if (ext === '.avif') {
        before += sourceSize
        after += (await stat(target)).size
      }
    }
  }
  const mb = (n) => (n / 1024 / 1024).toFixed(1)
  console.log(
    `Images: ${files.length} source file(s), ${written} copy(ies) written. ` +
      `Originals ${mb(before)} MB, AVIF ${mb(after)} MB.`,
  )
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await optimizeImages()
}
