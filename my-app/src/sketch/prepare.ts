import inkWide from '../scene/engraving/ink.webp'
import inkNarrow from '../scene/engraving/ink-1448.webp'

/** Decode the engraving's ink mask (the copy this screen uses) before the
    sketch is shown. Same CORS mode as the CSS mask, so it downloads once.
    Capped, so a slow network never holds the switch. */
export function prepareSketch() {
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.src = window.matchMedia('(min-width: 780px)').matches ? inkWide : inkNarrow
  const decoded = img.decode().catch(() => undefined)
  return Promise.race([decoded, new Promise((resolve) => setTimeout(resolve, 1500))])
}
