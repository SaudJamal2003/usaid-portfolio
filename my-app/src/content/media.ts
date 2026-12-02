/* Optimised copies of snapshot media. scripts/optimize-images.mjs writes an
   AVIF and a WebP next to every PNG or JPEG in public/content/media; this
   maps an original's URL to them. Anything else (bundled assets, remote
   URLs) has no copies and returns null, so callers fall back to the
   original. */

const SNAPSHOT_MEDIA = /^\/content\/media\/.+\.(png|jpe?g)$/i

export type OptimisedSources = { avif: string; webp: string }

export function optimisedSources(url: string): OptimisedSources | null {
  if (!SNAPSHOT_MEDIA.test(url)) return null
  const base = url.replace(/\.(png|jpe?g)$/i, '')
  return { avif: `${base}.avif`, webp: `${base}.webp` }
}

/** The single best file for a renderer that takes one URL (WebGL textures).
    WebP decodes everywhere this site runs. */
export function bestSingleSource(url: string): string {
  return optimisedSources(url)?.webp ?? url
}
