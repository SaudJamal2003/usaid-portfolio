import { useEffect, useRef } from 'react'
import { addFrameTask } from '../../lib/frameLoop'
import { useTheme } from '../../theme/context'
import type { LegacyWeather } from '../legacyWeather'

/* The one particle canvas: rain (monsoon, storm), stars (starry, chaand
   raat) and storm lightning. Painted behind the rooftops.

   - Text on the sky ([data-sky-text], [data-sky-zone]) is kept clear: no
     particle is drawn inside it, and lightning is a glow out over the sea
     that has faded away before it reaches the headline.
   - Capped counts, devicePixelRatio capped at 2, 30 fps on phones.
   - Runs only while visible on screen and the tab is visible.
   - prefers-reduced-motion: one still frame, no flashes. */

const SCENE_W = 1600
const SCENE_H = 560

type Drop = { x: number; y: number; len: number; speed: number }
type Star = { x: number; y: number; r: number; phase: number }

function rand(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/* Stars live in scene units so they stay put as the window resizes. */
const STARS: Star[] = (() => {
  const r = rand(11)
  return Array.from({ length: 22 }, () => ({ x: r() * SCENE_W, y: 120 + r() * 200, r: 0.8 + r() * 0.9, phase: r() * Math.PI * 2 }))
})()

/** Where the canvas is capped at 30 frames a second. */
const PHONE_QUERY = '(pointer: coarse), (max-width: 1023px)'

const HAS_PARTICLES: LegacyWeather[] = ['monsoon', 'storm', 'starry', 'chaand-raat']

export function WeatherCanvas() {
  const weather = useTheme().weather as LegacyWeather
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !HAS_PARTICLES.includes(weather)) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const style = getComputedStyle(document.documentElement)
    // Canvas can't parse color-mix(), so it reads the plain rgb() twin.
    const rainColor = style.getPropertyValue('--weather-rain-canvas').trim() || 'rgb(169 184 204 / 0.35)'
    const starColor = style.getPropertyValue('--k-stars').trim() || '#dfe6ff'
    const flashColor = style.getPropertyValue('--weather-flash').trim() || '#f4f6ff'

    let width = 0
    let height = 0
    let dpr = 1
    let zones: DOMRect[] = []
    let drops: Drop[] = []
    const random = rand(3)

    const measure = () => {
      const rect = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // Text on the sky (the headline's box, the header), relative to the
      // canvas, padded.
      zones = [...document.querySelectorAll('[data-sky-text], [data-sky-zone]')].map((el) => {
        const t = el.getBoundingClientRect()
        return new DOMRect(t.left - rect.left - 24, t.top - rect.top - 24, t.width + 48, t.height + 48)
      })
      const count = Math.round(Math.min(weather === 'storm' ? 260 : 180, (width * height) / 3500))
      drops = Array.from({ length: weather === 'monsoon' || weather === 'storm' ? count : 0 }, () => ({
        x: random() * width,
        y: random() * height,
        len: 10 + random() * 14,
        speed: (weather === 'storm' ? 900 : 650) + random() * 300,
      }))
    }

    const inZone = (x: number, y: number) =>
      zones.some((z) => x > z.left && x < z.right && y > z.top && y < z.bottom)

    // Scene units to canvas pixels (the layers use xMidYMax slice).
    const map = (sx: number, sy: number) => {
      const scale = Math.max(width / SCENE_W, height / SCENE_H)
      return [(width - SCENE_W * scale) / 2 + sx * scale, height - SCENE_H * scale + sy * scale]
    }

    // Development only: ?flash holds the lightning on, so tests can measure
    // the worst case instead of waiting for a random strike.
    const holdFlash = import.meta.env.DEV && new URLSearchParams(window.location.search).has('flash')
    let flashUntil = 0
    let nextFlash = performance.now() + 4000
    let last = performance.now()

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.clearRect(0, 0, width, height)

      if (weather === 'starry' || weather === 'chaand-raat') {
        ctx.fillStyle = starColor
        for (const s of STARS) {
          const [x, y] = map(s.x, s.y)
          if (inZone(x, y)) continue
          ctx.globalAlpha = reduced ? 0.7 : 0.55 + 0.2 * Math.sin(now / 1600 + s.phase)
          ctx.beginPath()
          ctx.arc(x, y, s.r, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.globalAlpha = 1
      }

      if (drops.length) {
        const slant = weather === 'storm' ? 0.28 : 0.12
        ctx.strokeStyle = rainColor
        ctx.lineWidth = 1.2
        ctx.beginPath()
        for (const d of drops) {
          if (!reduced) {
            d.y += d.speed * dt
            d.x += d.speed * slant * dt
            if (d.y > height) {
              d.y = -d.len
              d.x = random() * width - height * slant
            }
          }
          // Neither end of a streak may touch text on the sky.
          if (inZone(d.x, d.y) || inZone(d.x + d.len * slant, d.y + d.len)) continue
          ctx.moveTo(d.x, d.y)
          ctx.lineTo(d.x + d.len * slant, d.y + d.len)
        }
        ctx.stroke()
      }

      if (weather === 'storm' && !reduced) {
        if (now > nextFlash) {
          flashUntil = now + 260
          nextFlash = now + 6000 + Math.random() * 6000
        }
        if (holdFlash) flashUntil = now + 260
        if (now < flashUntil) {
          // Lightning out over the sea: a glow centred low on the right that
          // has faded to almost nothing before it reaches the headline, so
          // the text never needs a mask (a masked rectangle reads as a box).
          const strength = 0.35 * ((flashUntil - now) / 260)
          const [cx, cy] = map(1250, 330)
          const radius = Math.max(width, height) * 0.42
          const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
          glow.addColorStop(0, flashColor)
          glow.addColorStop(1, 'transparent')
          ctx.globalAlpha = strength
          ctx.fillStyle = glow
          ctx.fillRect(0, 0, width, height)
          ctx.globalAlpha = 1
        }
      }
    }

    // A task on the site's shared animation loop: it draws while the canvas
    // is on screen and the tab is visible, and goes dormant otherwise.
    // On phones and tablets the canvas paints at most 30 times a second:
    // rain still reads as rain, and the GPU does half the work.
    const minGap = window.matchMedia(PHONE_QUERY).matches ? 1000 / 30 - 2 : 0
    let drawn = 0
    let onScreen = true
    const running = () => onScreen && document.visibilityState === 'visible' && !reduced
    const task = addFrameTask((now) => {
      if (!running()) return false
      if (now - drawn >= minGap) {
        drawn = now
        draw(now)
      }
      return true
    })
    const start = () => {
      if (running() && task.wake()) last = performance.now()
    }

    measure()
    draw(performance.now())
    if (!reduced) start()

    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      if (onScreen && !reduced) start()
    })
    observer.observe(canvas)
    const resize = new ResizeObserver(() => {
      measure()
      draw(performance.now())
    })
    resize.observe(canvas)
    for (const el of document.querySelectorAll('[data-sky-text], [data-sky-zone]')) resize.observe(el)
    const onVisibility = () => {
      if (!reduced) start()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      task.remove()
      observer.disconnect()
      resize.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [weather])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
}
