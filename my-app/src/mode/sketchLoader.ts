/* Sketch mode lives in its own chunk (src/sketch/SketchShell.tsx, with its
   stylesheet): the default site never downloads it. It is fetched the first
   time sketch is entered, or on load when the saved mode is sketch, and
   kept for the rest of the page. */

export type SketchModule = typeof import('../sketch/SketchShell')

let loaded: SketchModule | null = null
let pending: Promise<SketchModule> | null = null

export function loadSketch(): Promise<SketchModule> {
  pending ??= Promise.all([import('../sketch/SketchShell'), import('../sketch/prepare')])
    .then(async ([module, { prepareSketch }]) => {
      // The engraving's ink mask, decoded before the sketch is shown, so
      // the transition reveals a drawn scene, not an empty band.
      await prepareSketch()
      loaded = module
      return module
    })
    .catch((error: unknown) => {
      pending = null
      throw error
    })
  return pending
}

/** The sketch chunk, once it has loaded; null before. */
export function sketchModule() {
  return loaded
}
