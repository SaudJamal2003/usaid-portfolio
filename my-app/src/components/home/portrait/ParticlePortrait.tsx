import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import photo192 from '../../../assets/portrait/portrait-192.webp'
import photo384 from '../../../assets/portrait/portrait-384.webp'
import dataUrl from '../../../assets/portrait/portrait-data.png'
import { filled, hero } from '../../../content/site'
import { addFrameTask, type FrameTask } from '../../../lib/frameLoop'
import type { PortraitGL, PortraitUniforms } from './portraitGL'

/* The hero portrait: Usaid's cutout photo that dissolves into ink particles.

   - Rest: the photo, perfectly still.
   - Hover (fine pointer), or touch and drag: the photo dissolves into
     particles in the engraving's ink (a few in the paler ink) that swirl
     around the pointer. Leaving, they flow back and the photo returns.
   - Click (or Enter, Space): the particles burst out and re-form, and a
     handwritten note appears.
   - While the cursor is over the portrait it also tilts a little, with
     depth (pseudo-depth from the cutout; up to about 15 degrees). Nothing
     moves while the cursor is elsewhere.
   It is a real button. Keyboard focus starts the dissolve.

   Cost: OGL and the renderer load on first use (a dynamic import): on hover
   devices when the mouse first moves with the portrait near the screen (and
   the browser is idle), on first touch on phones, or on focus. All motion is in the vertex shader;
   the CPU eases a few numbers in one task on the shared frame loop, which
   goes back to sleep as soon as everything has settled.
   Reduced motion: no particles; hover and focus cross-fade to a static
   stipple. No WebGL: the photo only. */

const NOTE_DEFAULT = "Yes, that's me"
const COUNT = { wide: 12000, narrow: 5000 }

type Motion = {
  dissolve: number
  target: number
  burstStart: number
  mouse: [number, number]
  mouseTarget: [number, number]
  tilt: [number, number]
  tiltTarget: [number, number]
}

const ease = (current: number, target: number, dt: number, ms: number) => current + (target - current) * (1 - Math.exp(-dt / ms))

function burstAt(now: number, start: number) {
  if (start < 0) return 0
  const t = (now - start) / 1000
  if (t < 0.3) return 1 - (1 - t / 0.3) ** 3
  const back = (t - 0.3) / 1.1
  if (back >= 1) return -1
  return 1 - back * back * (3 - 2 * back)
}

const inkOf = (el: HTMLElement) => ({
  ink: tokenRGB(el, '--ink-line'),
  pale: tokenRGB(el, '--ink-line-pale'),
  night: document.documentElement.dataset.theme === 'dark',
})

/** A CSS colour token as 0..1 RGB, for the shader. */
function tokenRGB(probe: HTMLElement, token: string): [number, number, number] {
  probe.style.color = `var(${token})`
  const match = getComputedStyle(probe).color.match(/[\d.]+/g) ?? ['0', '0', '0']
  return [Number(match[0]) / 255, Number(match[1]) / 255, Number(match[2]) / 255]
}

export function ParticlePortrait({ className = '' }: { className?: string }) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const glRef = useRef<PortraitGL | null>(null)
  const taskRef = useRef<FrameTask | null>(null)
  const motion = useRef<Motion>({ dissolve: 0, target: 0, burstStart: -1, mouse: [0, 0], mouseTarget: [0, 0], tilt: [0, 0], tiltTarget: [0, 0] })
  const loading = useRef(false)
  const stopResize = useRef<() => void>(() => {})
  const [ready, setReady] = useState(false)
  const [note, setNote] = useState(0)
  const [reduced, setReduced] = useState(false)

  const noteText = filled(hero.portraitNote) ?? NOTE_DEFAULT

  // One frame of easing; false once everything has settled.
  const run = useCallback((now: number, dt: number) => {
    const gl = glRef.current
    if (!gl) return false
    const m = motion.current
    m.dissolve = ease(m.dissolve, m.target, dt, m.target > m.dissolve ? 260 : 420)
    if (Math.abs(m.dissolve - m.target) < 0.002) m.dissolve = m.target
    let burst = burstAt(now, m.burstStart)
    if (burst < 0) {
      m.burstStart = -1
      burst = 0
    }
    for (const i of [0, 1]) {
      m.mouse[i] = ease(m.mouse[i], m.mouseTarget[i], dt, 90)
      m.tilt[i] = ease(m.tilt[i], m.tiltTarget[i], dt, 180)
    }
    const uniforms: PortraitUniforms = { dissolve: m.dissolve, burst, mouse: m.mouse, tilt: m.tilt, time: now / 1000 }
    gl.render(uniforms)
    const tiltMoving = Math.abs(m.tilt[0] - m.tiltTarget[0]) + Math.abs(m.tilt[1] - m.tiltTarget[1]) > 0.002
    return m.dissolve > 0 || m.target > 0 || m.burstStart >= 0 || tiltMoving
  }, [])

  // Start the renderer once. Every caller may call it; only the first loads.
  const init = useCallback(() => {
    if (loading.current || reduced) return
    const canvas = canvasRef.current
    const button = buttonRef.current
    if (!canvas || !button) return
    loading.current = true
    const load = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image()
        img.decoding = 'async'
        img.onload = () => resolve(img)
        img.onerror = reject
        img.src = src
      })
    const narrow = window.matchMedia('(max-width: 1023px)').matches
    Promise.all([import('./portraitGL'), load(photo384), load(dataUrl)])
      .then(([{ createPortraitGL }, photo, data]) => {
        const gl = createPortraitGL(canvas, { photo, data, count: narrow ? COUNT.narrow : COUNT.wide })
        // The canvas is twice the portrait, centred on it. Size it from the
        // button (OGL writes its own inline size on the canvas, so the
        // canvas's measured box can't be trusted), and follow resizes.
        gl.resize(button.offsetWidth * 2)
        const resizer = new ResizeObserver(() => {
          gl.resize(button.offsetWidth * 2)
          taskRef.current?.wake()
        })
        resizer.observe(button)
        stopResize.current = () => resizer.disconnect()
        gl.setColours(inkOf(button))
        glRef.current = gl
        // If the GPU drops the context, the photo comes back for good.
        canvas.addEventListener('webglcontextlost', () => {
          taskRef.current?.remove()
          taskRef.current = null
          glRef.current = null
          setReady(false)
        })
        taskRef.current = addFrameTask(run)
        setReady(true)
        taskRef.current.wake()
      })
      .catch(() => {
        // No WebGL (or it failed): the photo stays, nothing else changes.
        loading.current = true
      })
  }, [reduced, run])

  // Reduced motion, read once and followed.
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  // Hover devices: load once a real mouse has moved on the page and the
  // portrait is near the screen, when the browser is idle. Never during the
  // page load itself (nor in a test run that never moves the mouse).
  useEffect(() => {
    const button = buttonRef.current
    if (!button || reduced || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const hasIdle = typeof window.requestIdleCallback === 'function'
    let idle = 0
    let near = false
    let moved = false
    const maybeStart = () => {
      if (!near || !moved || idle) return
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
      const start = () => init()
      idle = hasIdle ? window.requestIdleCallback(start, { timeout: 1500 }) : window.setTimeout(start, 300)
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      moved = true
      maybeStart()
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting
        maybeStart()
      },
      { rootMargin: '200px' },
    )
    io.observe(button)
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
      if (hasIdle) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
    }
  }, [reduced, init])

  // The depth tilt follows the cursor, but only over the portrait itself
  // (fine pointers); leaving, it settles back to straight.
  useEffect(() => {
    if (!ready) return
    const button = buttonRef.current
    if (!button || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const onMove = (e: PointerEvent) => {
      const box = button.getBoundingClientRect()
      const clamp = (v: number) => Math.max(-1, Math.min(1, v))
      motion.current.tiltTarget = [clamp((e.clientX - (box.left + box.width / 2)) / (box.width / 2)), clamp(-(e.clientY - (box.top + box.height / 2)) / (box.height / 2))]
      taskRef.current?.wake()
    }
    const onLeave = () => {
      motion.current.tiltTarget = [0, 0]
      taskRef.current?.wake()
    }
    button.addEventListener('pointermove', onMove, { passive: true })
    button.addEventListener('pointerleave', onLeave)
    return () => {
      button.removeEventListener('pointermove', onMove)
      button.removeEventListener('pointerleave', onLeave)
    }
  }, [ready])

  // Theme or style changes: re-read the ink.
  useEffect(() => {
    if (!ready) return
    const button = buttonRef.current
    const observer = new MutationObserver(() => {
      if (!button || !glRef.current) return
      glRef.current.setColours(inkOf(button))
      taskRef.current?.wake()
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-style'] })
    return () => observer.disconnect()
  }, [ready])

  useEffect(
    () => () => {
      stopResize.current()
      taskRef.current?.remove()
      glRef.current?.destroy()
    },
    [],
  )

  const toLocal = (e: ReactPointerEvent): [number, number] => {
    const box = buttonRef.current!.getBoundingClientRect()
    return [((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2]
  }
  const dissolve = (on: boolean, at?: [number, number]) => {
    const m = motion.current
    m.target = on ? 1 : 0
    if (at) m.mouseTarget = at
    if (on && !glRef.current) init()
    taskRef.current?.wake()
  }

  return (
    <span className={`relative inline-block ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Usaid Ahmed, portrait"
        data-ready={ready}
        className="particle-portrait group relative block size-full rounded-full"
        onPointerEnter={(e) => e.pointerType === 'mouse' && dissolve(true, toLocal(e))}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' || e.buttons) motion.current.mouseTarget = toLocal(e)
        }}
        onPointerLeave={(e) => e.pointerType === 'mouse' && dissolve(false)}
        onPointerDown={(e) => e.pointerType !== 'mouse' && dissolve(true, toLocal(e))}
        onPointerUp={(e) => e.pointerType !== 'mouse' && window.setTimeout(() => dissolve(false), 500)}
        onPointerCancel={() => dissolve(false)}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && dissolve(true, [0, 0.1])}
        onBlur={() => dissolve(false)}
        onClick={() => {
          if (!glRef.current) init()
          motion.current.burstStart = performance.now()
          taskRef.current?.wake()
          setNote((n) => n + 1)
        }}
      >
        <span className="absolute inset-0">
          <img
            src={photo192}
            srcSet={`${photo192} 192w, ${photo384} 384w`}
            sizes="(min-width: 1024px) 192px, 144px"
            alt=""
            width={192}
            height={192}
            fetchPriority="high"
            className="particle-portrait-photo absolute inset-0 size-full"
          />
          <span aria-hidden="true" className="particle-portrait-stipple absolute inset-0" />
          <canvas ref={canvasRef} aria-hidden="true" className="particle-portrait-canvas pointer-events-none absolute -inset-1/2 size-[200%]" />
        </span>
      </button>
      {note > 0 && (
        <span key={note} aria-live="polite" className="particle-portrait-note pointer-events-none absolute left-[calc(100%-12px)] top-[2%] lg:left-[calc(100%+4px)] lg:top-[18%] whitespace-nowrap font-hand text-[clamp(24px,2.2vw,30px)] font-semibold leading-none text-ink">
          {noteText}
        </span>
      )}
    </span>
  )
}
