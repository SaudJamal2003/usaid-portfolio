/* Switching modes, as a view transition.

   Into sketch, the clean page redraws itself in ink: the sketch is revealed
   by a broad brush that crosses the screen in rows, left to right, then
   back, like hatching a page in. Each frame of the reveal is a clip-path
   polygon (the area the brush has covered so far, with wobbly, inky edges
   and a rounded tip) on the new page's snapshot. Out of sketch is the same
   drawing run backwards on the sketch's snapshot, so the strokes lift off
   the clean page in the reverse order.

   Light to dark (and back) is a short cross-fade. Reduced motion gets the
   cross-fade for every switch; a browser without view transitions just
   switches. index.css (data-mode-transition) holds the matching rules. */

export type ModeChange = 'in' | 'out' | 'tone'

const STROKE_MS = 1150
const FADE = 'fade'
const FRAMES = 36
/** Points along each edge of a stroke: denser near the tip. */
const EDGE_POINTS = 20

type Point = [number, number]

function easeInOut(t: number) {
  return -(Math.cos(Math.PI * t) - 1) / 2
}

/** A slow, deterministic wobble for a stroke's edge at x. */
function wobble(x: number, row: number, side: number) {
  return Math.sin(x * 0.011 + row * 1.7 + side * 2.3) * 0.6 + Math.sin(x * 0.027 + row * 3.1 + side) * 0.4
}

function signedArea(points: Point[]) {
  let area = 0
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i]
    const [x2, y2] = points[(i + 1) % points.length]
    area += x1 * y2 - x2 * y1
  }
  return area / 2
}

/** The covered area at progress p (0 to 1) as one path() of row polygons.
    Every frame has the same rows and points, so the frames interpolate. */
function strokePath(p: number, width: number, height: number) {
  const rows = height < 700 ? 4 : 5
  const band = height / rows
  const half = band * 0.75
  const pad = half * 1.3
  const span = width + pad * 2
  const tilt = band * 0.16
  const edge = band * 0.08
  let d = ''

  for (let row = 0; row < rows; row++) {
    const q = Math.min(1, Math.max(0, p * rows - row))
    const forward = row % 2 === 0
    const start = forward ? -pad : width + pad
    const length = q * span
    const head = start + (forward ? length : -length)
    const centre = (row + 0.5) * band
    const slope = (row % 2 ? -1 : 1) * tilt
    const extraTop = row === 0 ? band * 0.4 : 0
    const extraBottom = row === rows - 1 ? band * 0.4 : 0
    const tip = Math.min(half * 0.9, length / 2)

    const top: Point[] = []
    const bottom: Point[] = []
    for (let i = 0; i < EDGE_POINTS; i++) {
      // Spaced closer together toward the head, where the tip curves.
      const u = i / (EDGE_POINTS - 1)
      const f = 1 - (1 - u) * (1 - u)
      const x = start + (head - start) * f
      const fromHead = (1 - f) * length
      const round = tip > 0 && fromHead < tip ? Math.sqrt(1 - (1 - fromHead / tip) ** 2) : 1
      const y = centre + slope * (x / width - 0.5)
      top.push([x, y - (half + extraTop) * round + edge * wobble(x, row, 0)])
      bottom.push([x, y + (half + extraBottom) * round + edge * wobble(x, row, 1)])
    }
    let polygon = [...top, ...bottom.reverse()]
    // One winding for every row, so overlaps add up instead of cancelling.
    if (signedArea(polygon) < 0) polygon = polygon.reverse()
    d += `M${polygon.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`
  }
  return `path('${d}')`
}

function strokeFrames(width: number, height: number) {
  return Array.from({ length: FRAMES }, (_, i) => ({ clipPath: strokePath(easeInOut(i / (FRAMES - 1)), width, height) }))
}

/** Runs update (a synchronous DOM change) as the transition for change. */
export function runModeTransition(change: ModeChange, update: () => void) {
  const root = document.documentElement
  if (!document.startViewTransition) {
    update()
    return Promise.resolve()
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const drawn = change !== 'tone' && !reduced
  root.dataset.modeTransition = drawn ? change : FADE
  const transition = document.startViewTransition(update)
  if (drawn) {
    void transition.ready.then(() => {
      root.animate(strokeFrames(window.innerWidth, window.innerHeight), {
        duration: STROKE_MS,
        easing: 'linear',
        fill: 'both',
        direction: change === 'in' ? 'normal' : 'reverse',
        pseudoElement: change === 'in' ? '::view-transition-new(root)' : '::view-transition-old(root)',
      })
    }, () => undefined)
  }
  return transition.finished.then(
    () => {
      delete root.dataset.modeTransition
    },
    () => {
      delete root.dataset.modeTransition
    },
  )
}
