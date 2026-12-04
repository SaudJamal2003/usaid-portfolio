import { useEffect, useRef } from 'react'
import { useMode } from '../../../mode/context'
import { COLS, ROWS, sceneGrid, type Grid } from './scenes'

/* The pixel scenery across the top of the default home: one canvas, the
   scene's cells drawn as square tiles with a hairline of page between
   them. The cells are as wide as the screen allows (160 across), but never
   smaller than 6px, so a phone shows the middle of the scene at a size
   that still reads. index.css (.pixel-band) sizes the band from the same
   cell and fades its bottom into the page. Day in light mode, night in
   dark. Still for now: the scenes start moving in the next step. */

/** The cell, in CSS px, for a band this wide (index.css has the same rule). */
function cellSize(width: number) {
  return Math.max(width / COLS, 6)
}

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

  const cell = cellSize(width)
  const left = (width - COLS * cell) / 2
  // A hairline between cells, scaled a little with the cell.
  const gap = Math.max(1, Math.round(cell * dpr * 0.11))
  const edge = (v: number) => Math.round(v * dpr)

  for (let y = 0; y < ROWS; y++) {
    const y0 = edge(y * cell)
    if (y0 >= canvas.height) break
    const h = edge((y + 1) * cell) - y0 - gap
    for (let x = 0; x < COLS; x++) {
      const x0 = edge(left + x * cell)
      const x1 = edge(left + (x + 1) * cell)
      if (x1 <= 0 || x0 >= canvas.width) continue
      const rgb = grid[y * COLS + x]
      if (rgb < 0) continue
      ctx.fillStyle = `#${rgb.toString(16).padStart(6, '0')}`
      ctx.fillRect(x0, y0, x1 - x0 - gap, h)
    }
  }
}

export function PixelBand() {
  const { mode } = useMode()
  const night = mode === 'dark'
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const grid = sceneGrid('meadow', night)
    const draw = () => paint(canvas, grid)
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
