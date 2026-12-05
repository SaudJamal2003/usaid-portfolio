import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import photo192 from '../../../assets/portrait/portrait-192.webp'
import photo384 from '../../../assets/portrait/portrait-384.webp'
import { addFrameTask, type FrameTask } from '../../../lib/frameLoop'
import { useMode } from '../../../mode/context'

/* The default hero's portrait: the pixel version of sketch mode's ink-dot
   portrait. The portrait itself never moves.

   - Rest: the black-and-white cutout photo, its shoulders fading out.
   - While a mouse is over it, and only then: the photo turns into square
     pixels, its own grays sampled cell by cell with a few orange flecks,
     that scatter into a loose cloud leaning toward the cursor and drifting
     round it, following as it moves. When the cursor leaves they flow back
     home and the photo returns.
   - Touch: a tap toggles it (dragging moves the cloud). Keyboard: Enter or
     Space toggles it.
   - Reduced motion: a crossfade to the pixels, standing still at home.

   A plain 2D canvas, twice the portrait's size and centred on it so the
   pixels can stray past its edge. The pixels are sampled on first use; one
   task on the shared frame loop moves them and sleeps once they are home. */

/** The pixel size, in CSS pixels. */
const CELL = 4
/** Gray steps the photo is reduced to. */
const LEVELS = 7
/** Share of the pixels that are orange. */
const FLECKS = 0.035

type Pixels = {
  /** Home positions on the canvas, CSS pixels, two per pixel. */
  home: Float32Array
  at: Float32Array
  /** Per pixel: colour index, follow weight, orbit radius and phase, pace. */
  colour: Uint8Array
  weight: Float32Array
  radius: Float32Array
  phase: Float32Array
  pace: Float32Array
  /** Gray levels as CSS colours, then the accent last. */
  palette: string[]
  size: number
}

function hash(i: number, seed: number) {
  let h = Math.imul(i ^ seed, 0x9e3779b1)
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296
}

/** The accent, from its token. */
function accentOf(el: HTMLElement) {
  el.style.color = 'var(--accent-display)'
  const value = getComputedStyle(el).color
  el.style.color = ''
  return value
}

/** Sample the photo into pixels: one per cell where the cutout (with the
    same bottom fade as the photo) is solid enough. */
function sample(img: HTMLImageElement, size: number, accent: string): Pixels {
  const n = Math.round(size / CELL)
  const probe = document.createElement('canvas')
  probe.width = n
  probe.height = n
  const ctx = probe.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, n, n)
  const data = ctx.getImageData(0, 0, n, n).data
  const cells: number[] = []
  let lo = 255
  let hi = 0
  for (let y = 0; y < n; y++) {
    // The photo's mask: solid to 78% of the way down, then fading out.
    const fade = Math.min(1, Math.max(0, (1 - (y + 0.5) / n) / 0.22))
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4
      const alpha = (data[i + 3] / 255) * fade
      // Solid cells always; half-solid ones only some of the time, a dither.
      if (alpha < 0.3 || (alpha < 0.75 && hash(y * n + x, 7) > (alpha - 0.3) / 0.45)) continue
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
      lo = Math.min(lo, gray)
      hi = Math.max(hi, gray)
      cells.push(x, y, gray)
    }
  }
  const count = cells.length / 3
  const offset = size / 2
  const pixels: Pixels = {
    home: new Float32Array(count * 2),
    at: new Float32Array(count * 2),
    colour: new Uint8Array(count),
    weight: new Float32Array(count),
    radius: new Float32Array(count),
    phase: new Float32Array(count),
    pace: new Float32Array(count),
    palette: [],
    size,
  }
  for (let k = 0; k < LEVELS; k++) {
    const v = Math.round(lo + ((hi - lo) * k) / (LEVELS - 1))
    pixels.palette.push(`rgb(${v} ${v} ${v})`)
  }
  pixels.palette.push(accent)
  for (let k = 0; k < count; k++) {
    const [x, y, gray] = [cells[k * 3], cells[k * 3 + 1], cells[k * 3 + 2]]
    pixels.home[k * 2] = pixels.at[k * 2] = offset + x * CELL
    pixels.home[k * 2 + 1] = pixels.at[k * 2 + 1] = offset + y * CELL
    pixels.colour[k] = hash(k, 3) < FLECKS ? LEVELS : Math.round(((gray - lo) / Math.max(1, hi - lo)) * (LEVELS - 1))
    pixels.weight[k] = 0.04 + hash(k, 4) * 0.2
    pixels.radius[k] = 1.5 + hash(k, 5) ** 2 * size * 0.09
    pixels.phase[k] = hash(k, 6) * Math.PI * 2
    pixels.pace[k] = 90 + hash(k, 8) * 200
  }
  return pixels
}

export function PixelPortrait({ className = '' }: { className?: string }) {
  const { mode } = useMode()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const pixels = useRef<Pixels | null>(null)
  const task = useRef<FrameTask | null>(null)
  /** Whether the pixels are out, where the cursor is (canvas pixels), the
      pointer type of the last press, and the clock for the drift. */
  const state = useRef({ on: false, cursor: [0, 0], press: '', clock: 0, still: false })
  /** Puts the pixels out (true) or home (false); set up by the effect. */
  const toggle = useRef<(on: boolean) => void>(() => {})

  // The pixels are sampled again when the theme changes (the accent does).
  useEffect(() => {
    pixels.current = null
  }, [mode])

  useEffect(() => {
    const canvas = canvasRef.current!
    const button = buttonRef.current!
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let hide = 0

    const draw = () => {
      const p = pixels.current
      const ctx = canvas.getContext('2d')
      if (!p || !ctx) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const side = p.size * 2
      if (canvas.width !== Math.round(side * dpr)) {
        canvas.width = canvas.height = Math.round(side * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, side, side)
      for (let c = 0; c < p.palette.length; c++) {
        ctx.fillStyle = p.palette[c]
        for (let k = 0; k < p.colour.length; k++) {
          if (p.colour[k] !== c) continue
          // Whole pixels, a hairline apart, like the band's cells.
          ctx.fillRect(Math.round(p.at[k * 2]), Math.round(p.at[k * 2 + 1]), CELL - 0.5, CELL - 0.5)
        }
      }
    }

    // One frame: every pixel eases toward its place, out in the cloud or
    // home. False once they are all home and the photo is back.
    const run = (_now: number, dt: number) => {
      const p = pixels.current
      if (!p) return false
      const s = state.current
      s.clock += dt
      // How far round the cursor the pixels scatter, and how far they go.
      const reach = p.size * 0.42
      const shove = p.size * 0.3
      let away = 0
      for (let k = 0; k < p.colour.length; k++) {
        const hx = p.home[k * 2]
        const hy = p.home[k * 2 + 1]
        let tx = hx
        let ty = hy
        if (s.on && !s.still) {
          // Scatter from the cursor (a clearing round it that goes where
          // it goes), lean a little toward it, and drift round a small orbit.
          const dx = hx - s.cursor[0]
          const dy = hy - s.cursor[1]
          const d = Math.hypot(dx, dy) || 1
          const push = Math.max(0, 1 - d / reach) ** 1.5 * shove
          const a = p.phase[k] + s.clock / (900 + p.pace[k] * 4)
          tx = hx + (dx / d) * push - dx * p.weight[k] + Math.cos(a) * p.radius[k]
          ty = hy + (dy / d) * push - dy * p.weight[k] + Math.sin(a) * p.radius[k]
        }
        const pace = s.on ? p.pace[k] : p.pace[k] * 0.9
        const f = 1 - Math.exp(-dt / pace)
        p.at[k * 2] += (tx - p.at[k * 2]) * f
        p.at[k * 2 + 1] += (ty - p.at[k * 2 + 1]) * f
        away = Math.max(away, Math.abs(tx - p.at[k * 2]) + Math.abs(ty - p.at[k * 2 + 1]))
      }
      if (!s.on && away < 0.75) {
        p.at.set(p.home)
        draw()
        // The photo fades back in over the pixels, then they go.
        button.dataset.pixels = 'off'
        hide = window.setTimeout(() => canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height), 220)
        return false
      }
      draw()
      return s.on && !s.still ? true : away >= 0.75
    }

    task.current = addFrameTask(run)
    const start = (on: boolean) => {
      const s = state.current
      const img = imgRef.current
      if (on && !pixels.current) {
        if (!img?.complete || !img.naturalWidth) return
        pixels.current = sample(img, button.offsetWidth, accentOf(button))
      }
      if (!pixels.current) return
      window.clearTimeout(hide)
      s.on = on
      s.still = reduce.matches
      if (on) {
        draw()
        button.dataset.pixels = 'on'
      } else if (s.still) {
        // Reduced motion: the photo fades back over the still pixels.
        button.dataset.pixels = 'off'
        hide = window.setTimeout(() => canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height), 220)
        return
      }
      if (!s.still) task.current?.wake()
    }
    toggle.current = start

    return () => {
      window.clearTimeout(hide)
      task.current?.remove()
    }
  }, [])

  /** The pointer, in the canvas's pixels (the canvas is twice the size,
      centred on the portrait). */
  const aim = (e: ReactPointerEvent) => {
    const box = buttonRef.current!.getBoundingClientRect()
    state.current.cursor = [e.clientX - box.left + box.width / 2, e.clientY - box.top + box.height / 2]
  }

  return (
    <span className={`relative inline-block ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Usaid Ahmed, portrait"
        data-pixels="off"
        className="pixel-portrait relative block size-full rounded-full"
        onPointerEnter={(e) => {
          if (e.pointerType !== 'mouse') return
          aim(e)
          toggle.current(true)
        }}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' || e.buttons) aim(e)
        }}
        onPointerLeave={(e) => e.pointerType === 'mouse' && toggle.current(false)}
        onPointerDown={(e) => {
          state.current.press = e.pointerType
          if (e.pointerType !== 'mouse') aim(e)
        }}
        onClick={(e) => {
          // Touch taps and the keyboard toggle; a mouse already has hover.
          const press = state.current.press
          state.current.press = ''
          if (press === 'mouse') return
          if (e.detail === 0) {
            const size = buttonRef.current!.offsetWidth
            state.current.cursor = [size, size * 0.9]
          }
          toggle.current(!state.current.on)
        }}
        onBlur={() => toggle.current(false)}
      >
        <img
          ref={imgRef}
          src={photo384}
          srcSet={`${photo192} 192w, ${photo384} 384w`}
          sizes="(min-width: 1024px) 192px, 144px"
          width={384}
          height={384}
          alt=""
          fetchPriority="high"
          decoding="async"
          className="pixel-portrait-photo portrait-fade absolute inset-0 size-full object-contain"
        />
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute -inset-1/2 size-[200%]" />
      </button>
    </span>
  )
}
