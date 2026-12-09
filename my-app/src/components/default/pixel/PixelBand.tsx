import { useEffect, useRef } from 'react'
import { addFrameTask } from '../../../lib/frameLoop'
import { onScrollFrame } from '../../../lib/scrollEffects'
import { useMode } from '../../../mode/context'
import { useTools } from '../../../tools/context'
import { COLS, ROWS, SCENES, scene, type Grid } from './scenes'
import { weatherOver } from './weather'

/* The pixel scenery across the top of the default home: one canvas, the
   scene's cells drawn as 5px square tiles with a hairline of page between
   them, like a fine mosaic. The band is exactly as tall as sketch mode's
   engraving band (index.css, .pixel-band), so the hero does not move when
   the mode changes; the cells stay 5px at every size: a wider screen sees
   more of the scene across, a shorter band loses sky from the top. The
   scene is anchored at the bottom and centred; its bottom fades into the
   page. Day in light mode, night in dark.

   The four scenes play in turn. Each is held for 5.5 seconds with its
   small motions stepping at 10 frames a second (pixel-art time, never
   tweened), then the next one takes over in 0.6 seconds: every cell, at
   its own random moment, breaks into a pale speck and comes back as the
   next scene's cell, so the change is a speckle that thickens and clears.

   Each step is one timer and one callback on the shared frame loop
   (lib/frameLoop.ts), so nothing runs between steps, and only the cells
   that changed are painted. It stops while the tab is hidden or the band
   is off screen. With reduced motion, one still scene and no cycling.

   The header's weather (monsoon, haze) is drawn over every frame in cells
   (./weather.ts).

   ?scene=seafront (meadow, seafront, rooftops, monsoon) picks the first
   scene.

   As the page scrolls the band drifts up a little further than the page,
   24px at most. */

const CELL = 5
/** Below this width the scenes put their sun where a phone can see it. */
const NARROW = 640
/** One step of the held scene: 10 frames a second. */
const STEP = 100
/** How long each scene is held, and the change to the next. */
const HOLD = 5500
const CHANGE = 600
/** The change steps a little faster, so the speckle reads as a burst. */
const CHANGE_STEP = 50
/** The speckle: light by day, a pale blue by night (artwork, like the
    scenes' own colours), and how far a speck goes toward it. */
const SPECK = { day: 0xffffff, night: 0x9aa3d6 }
const SPECK_MIX = { day: 0.82, night: 0.55 }

/** Each cell's moment in the change, 0 to 1, fixed so it is the same every
    time. A cell breaks up at 0.6 of it and is whole again 0.4 later. */
const MOMENT = (() => {
  const list = new Float32Array(COLS * ROWS)
  for (let i = 0; i < list.length; i++) {
    let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b)
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
    list[i] = ((h ^ (h >>> 16)) >>> 0) / 4294967296
  }
  return list
})()

function mix(a: number, b: number, t: number) {
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t)
  return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}

/** The change from `from` to `to` at progress p (0 to 1), into `out`. */
function speckle(from: Grid, to: Grid, p: number, out: Grid, speck: number, amount: number) {
  for (let i = 0; i < out.length; i++) {
    const start = MOMENT[i] * 0.6
    if (p < start) out[i] = from[i]
    else if (p >= start + 0.4) out[i] = to[i]
    else {
      const k = (p - start) / 0.4
      const rgb = k < 0.5 ? from[i] : to[i]
      out[i] = rgb < 0 ? rgb : mix(rgb, speck, amount * (1 - Math.abs(k - 0.5)))
    }
  }
}

/* The strings for the scene's colours. Twinkles and cross-fades mix new ones
   for as long as the page is open, so the memo is emptied when it fills. */
const colours = new Map<number, string>()
const css = (rgb: number) => {
  let value = colours.get(rgb)
  if (!value) {
    value = `#${rgb.toString(16).padStart(6, '0')}`
    if (colours.size >= 1024) colours.clear()
    colours.set(rgb, value)
  }
  return value
}

/** Paints grids onto the canvas, only the cells that differ from the last. */
function painter(canvas: HTMLCanvasElement) {
  const last = new Int32Array(COLS * ROWS)
  let ctx: CanvasRenderingContext2D | null = null
  let dpr = 1
  let left = 0
  let top = 0
  let width = 0

  return {
    /** Fit the canvas to its box; everything is painted afresh. */
    resize() {
      width = canvas.clientWidth
      const height = canvas.clientHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx = canvas.getContext('2d')
      // Centred across, anchored at the bottom.
      left = (width - COLS * CELL) / 2
      top = height - ROWS * CELL
      last.fill(-2)
    },
    get width() {
      return width
    },
    draw(grid: Grid) {
      if (!ctx || !width) return
      const edge = (v: number) => Math.round(v * dpr)
      const x0 = Math.max(0, Math.floor(-left / CELL))
      const x1 = Math.min(COLS, Math.ceil((width - left) / CELL))
      const y0 = Math.max(0, Math.floor(-top / CELL))
      for (let y = y0; y < ROWS; y++) {
        const top0 = edge(top + y * CELL)
        const top1 = edge(top + (y + 1) * CELL)
        for (let x = x0; x < x1; x++) {
          const i = y * COLS + x
          const rgb = grid[i]
          if (rgb === last[i]) continue
          last[i] = rgb
          const left0 = edge(left + x * CELL)
          const left1 = edge(left + (x + 1) * CELL)
          ctx.clearRect(left0, top0, left1 - left0, top1 - top0)
          if (rgb < 0) continue
          ctx.fillStyle = css(rgb)
          // One device pixel of page between cells.
          ctx.fillRect(left0, top0, left1 - left0 - 1, top1 - top0 - 1)
        }
      }
    },
  }
}

function sceneFromUrl(): number {
  const asked = new URLSearchParams(window.location.search).get('scene')
  return Math.max(0, (SCENES as readonly string[]).indexOf(asked ?? ''))
}

export function PixelBand() {
  const { mode } = useMode()
  const { weather } = useTools()
  const night = mode === 'dark'
  const ref = useRef<HTMLCanvasElement>(null)
  /** The scene on show, kept when the theme changes. */
  const current = useRef<number | null>(null)
  const band = useRef<HTMLDivElement>(null)

  useEffect(
    () =>
      onScrollFrame(() => {
        if (band.current) band.current.style.transform = `translateY(${-Math.min(24, window.scrollY * 0.08)}px)`
      }),
    [],
  )

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const paint = painter(canvas)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const out = new Int32Array(COLS * ROWS)
    const speck = night ? SPECK.night : SPECK.day
    const amount = night ? SPECK_MIX.night : SPECK_MIX.day

    current.current ??= sceneFromUrl()
    let index = current.current
    /** Steps into the hold, and milliseconds into the change (-1: holding). */
    let t = 0
    let change = -1
    /** Every step, for the weather's motion. */
    let step = 0

    const get = (k: number) => scene(SCENES[k % SCENES.length], night, paint.width < NARROW)
    const show = () => {
      let grid: Grid
      if (change < 0) grid = get(index).frame(t)
      else {
        speckle(get(index).frame(t), get(index + 1).frame(0), change / CHANGE, out, speck, amount)
        grid = out
      }
      // The frame's grid is rebuilt every call, so the weather can go on it.
      weatherOver(grid, weather, night, step)
      paint.draw(grid)
    }
    const advance = () => {
      step++
      if (change < 0) {
        t++
        // Halfway through the hold, build the next scene, so the change
        // itself never waits for it.
        if (t === Math.round(HOLD / STEP / 2)) get(index + 1)
        if (t * STEP >= HOLD) change = 0
      } else {
        change += CHANGE_STEP
        if (change > CHANGE) {
          index = (index + 1) % SCENES.length
          current.current = index
          change = -1
          t = 0
        }
      }
    }

    let timer = 0
    let running = false
    const task = addFrameTask(() => {
      advance()
      show()
      if (running) timer = window.setTimeout(() => task.wake(), change < 0 ? STEP : CHANGE_STEP)
      return false
    })
    let onScreen = true
    const update = () => {
      const run = onScreen && !document.hidden && !reduce.matches
      if (run === running) return
      running = run
      window.clearTimeout(timer)
      if (run) timer = window.setTimeout(() => task.wake(), STEP)
      else if (reduce.matches) {
        // Reduced motion: the scene on show, still, at its first frame.
        change = -1
        t = 0
        show()
      }
    }

    paint.resize()
    show()
    canvas.dataset.ready = ''
    update()

    const resize = new ResizeObserver(() => {
      paint.resize()
      show()
    })
    resize.observe(canvas)
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      update()
    })
    seen.observe(canvas)
    document.addEventListener('visibilitychange', update)
    reduce.addEventListener('change', update)
    return () => {
      running = false
      window.clearTimeout(timer)
      task.remove()
      resize.disconnect()
      seen.disconnect()
      document.removeEventListener('visibilitychange', update)
      reduce.removeEventListener('change', update)
    }
  }, [night, weather])

  return (
    <div ref={band} aria-hidden="true" className="pixel-band">
      <canvas ref={ref} className="block size-full" />
    </div>
  )
}
