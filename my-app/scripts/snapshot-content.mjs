/**
 * Freezes the CMS's published content into the portfolio.
 *
 *   npm run content:snapshot
 *
 * Writes src/content/snapshot/{content,caseStudies}.json and downloads every
 * image they reference into public/content/media/, rewriting the URLs to point
 * there. The portfolio renders from that snapshot whenever the CMS integration
 * is switched off (see src/cms/README.md), so the site needs nothing from the
 * CMS at runtime -- not the API, and not its media bucket either.
 *
 * Re-run it to pull in whatever has been published since.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { optimizeImages } from './optimize-images.mjs'

const CMS_URL = (process.env.CMS_URL ?? 'https://cms.usaidux.space').replace(/\/$/, '')

/* Case studies with a hand-built page in src/pages. Their route never reaches
   the block renderer, so there is nothing to gain from freezing their blocks. */
const HAND_BUILT = new Set(['shukar-hai'])

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const snapshotDir = path.join(root, 'src/content/snapshot')
const mediaDir = path.join(root, 'public/content/media')
const MEDIA_PUBLIC_PATH = '/content/media'

async function getJson(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} -> HTTP ${response.status}`)
  return response.json()
}

/* A media record is recognised by shape, wherever it sits in the payload, so a
   new field on the CMS side is picked up without touching this script. */
const isMedia = (value) =>
  value && typeof value === 'object' && typeof value.url === 'string' && typeof value.mimeType === 'string'

const downloads = new Map()

function localise(url) {
  if (!/^https?:\/\//.test(url)) return url
  const name = path.basename(new URL(url).pathname)
  downloads.set(url, name)
  return `${MEDIA_PUBLIC_PATH}/${name}`
}

function localiseMedia(node) {
  if (Array.isArray(node)) return node.map(localiseMedia)
  if (!node || typeof node !== 'object') return node
  if (isMedia(node)) {
    return {
      ...node,
      url: localise(node.url),
      thumbUrl: node.thumbUrl ? localise(node.thumbUrl) : node.thumbUrl,
      mediumUrl: node.mediumUrl ? localise(node.mediumUrl) : node.mediumUrl,
    }
  }
  return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, localiseMedia(value)]))
}

const content = await getJson(`${CMS_URL}/api/v1/content`)

const caseStudies = {}
for (const { slug } of content.caseStudies ?? []) {
  if (HAND_BUILT.has(slug)) continue
  caseStudies[slug] = await getJson(`${CMS_URL}/api/v1/case-studies/${encodeURIComponent(slug)}`)
}

const frozenContent = localiseMedia(content)
const frozenCaseStudies = localiseMedia(caseStudies)

await mkdir(snapshotDir, { recursive: true })
await mkdir(mediaDir, { recursive: true })

for (const [url, name] of downloads) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} -> HTTP ${response.status}`)
  await writeFile(path.join(mediaDir, name), Buffer.from(await response.arrayBuffer()))
}

await writeFile(path.join(snapshotDir, 'content.json'), `${JSON.stringify(frozenContent, null, 2)}\n`)
await writeFile(path.join(snapshotDir, 'caseStudies.json'), `${JSON.stringify(frozenCaseStudies, null, 2)}\n`)

console.log(
  `Snapshot of ${CMS_URL}: ${Object.keys(frozenCaseStudies).length} case study page(s), ${downloads.size} media file(s).`,
)

// AVIF and WebP copies of anything new, so pages never ship the raw PNGs.
await optimizeImages(mediaDir)
