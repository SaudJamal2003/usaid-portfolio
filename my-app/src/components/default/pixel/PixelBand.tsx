import { useEffect, useRef } from 'react'
import { useMode } from '../../../mode/context'
import { COLS, ROWS, SCENES, sceneGrid, type Grid, type SceneId } from './scenes'

/* The pixel scenery across the top of the default home: one canvas, the
   scene's cells drawn as 5px square tiles with a hairline of page between
   them, like a fine mosaic. The band is exactly as tall as sketch mode's
   engraving band (index.css, .pixel-band), so the hero does not move when
   the mode changes; the cells stay 5px at every size: a wider screen sees
   more of the scene across, a shorter band loses sky from the top. The
   scene is anchored at the bottom and centred; its bottom fades into the
   page. Day in light mode, night in dark.

   Still for now: the scenes start moving in the next step. ?scene=seafront
   (meadow, seafront, rooftops, monsoon) picks the scene shown. */

const CELL = 5
/** Below this width the scene puts its sun where a phone can see it. */
const NARROW = 640

function paint(canvas: HTMLCanvasElement, grid: Grid) {
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (!width || !height) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  // Centred across, anchored at the bottom.
  const left = (width - COLS * CELL) / 2
  const top = height - ROWS * CELL
  // One device pixel of page between cells.
  const gap = 1
  const edge = (v: number) => Math.round(v * dpr)

  for (let y = 0; y < ROWS; y++) {
    const y0 = edge(top + y * CELL)
    const y1 = edge(top + (y + 1) * CELL)
    if (y1 <= 0) continue
    for (let x = 0; x < COLS; x++) {
      const x0 = edge(left + x * CELL)
      const x1 = edge(left + (x + 1) * CELL)
      if (x1 <= 0 || x0 >= canvas.width) continue
      const rgb = grid[y * COLS + x]
      if (rgb < 0) continue
      ctx.fillStyle = `#${rgb.toString(16).padStart(6, '0')}`
      ctx.fillRect(x0, y0, x1 - x0 - gap, y1 - y0 - gap)
    }
  }
}

function sceneFromUrl(): SceneId {
  const asked = new URLSearchParams(window.location.search).get('scene')
  return (SCENES as readonly string[]).includes(asked ?? '') ? (asked as SceneId) : 'meadow'
}

export function PixelBand() {
  const { mode } = useMode()
  const night = mode === 'dark'
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const scene = sceneFromUrl()
    const draw = () => paint(canvas, sceneGrid(scene, night, canvas.clientWidth < NARROW))
    draw()
    canvas.dataset.ready = ''
    const resize = new ResizeObserver(draw)
    resize.observe(canvas)
    return () => resize.disconnect()
  }, [night])

  return (
    <div aria-hidden="true" className="pixel-band">
      <canvas ref={ref} className="block size-full" />
    </div>
  )
}
