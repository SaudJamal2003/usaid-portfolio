import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import sunSvg from './layers/sun.svg?raw'
import moonSvg from './layers/moon.svg?raw'
import { useEggs } from '../eggs/context'
import { useTheme } from '../theme/context'
import { bodyPosition, formatHour, hourAtX, BODY_HIT_RADIUS, type BodyTrack } from '../theme/timeOfDay'
import type { LegacyWeather } from './legacyWeather'

/* Egg 1: drag the sun (or the moon) across the sky to change the time of
   day. Also a keyboard slider: arrows move half an hour, Page Up and Down two
   hours, Home and End to midnight. The theme still picks day or night.

   It lives on its own svg with the scene's frame, so it lines up with the
   layers at every size, and travels only the right half of the sky, never
   behind the headline. */

const SIZE = 84 // scene units

/* Sparkle on the water under the light: [offset from the light's x at the
   horizon, y, width, opacity], a few soft strokes widening toward the shore. */
const GLINTS: [number, number, number, number][] = Array.from({ length: 18 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1
  const y = 396 + r(1) ** 1.3 * 56
  return [(r(2) - 0.5) * 40, y, 8 + r(3) * 22, 0.25 + r(4) * 0.4]
})

/* The SVG files are 100 x 100; strip their own <svg> wrapper and nest the
   inside at the body's position. */
const inner = (svg: string) => svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'))
const SUN = inner(sunSvg)
const MOON = inner(moonSvg)

export function SunMoon({ track }: { track: BodyTrack }) {
  const { t, setHour } = useTheme()
  const weather = useTheme().weather as LegacyWeather
  const svgRef = useRef<SVGSVGElement>(null)
  const dragging = useRef(false)
  const { x, y, night } = bodyPosition(t, track)

  const toHour = (clientX: number, clientY: number) => {
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM()
    if (!svg || !ctm) return
    const point = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse())
    setHour(hourAtX(point.x, track))
  }

  const { markFound } = useEggs()
  const bodyRef = useRef<SVGGElement>(null)
  const moved = useRef(false)

  const onPointerDown = (e: PointerEvent<SVGGElement>) => {
    moved.current = false
    dragging.current = true
    svgRef.current?.setPointerCapture(e.pointerId)
    toHour(e.clientX, e.clientY)
  }
  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (dragging.current) {
      moved.current = true
      toHour(e.clientX, e.clientY)
    }
  }
  const onPointerUp = () => {
    // Egg 1 counts once the sun has actually been dragged somewhere.
    if (dragging.current && moved.current) markFound('drag-sun', bodyRef.current)
    dragging.current = false
  }

  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    const step =
      e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 0.5
      : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -0.5
      : e.key === 'PageUp' ? 2
      : e.key === 'PageDown' ? -2
      : null
    if (e.key === 'Home') return (e.preventDefault(), setHour(0), markFound('drag-sun', bodyRef.current))
    if (e.key === 'End') return (e.preventDefault(), setHour(23.99), markFound('drag-sun', bodyRef.current))
    if (step === null) return
    e.preventDefault()
    setHour(t + step)
    markFound('drag-sun', bodyRef.current)
  }

  const crescent = weather === 'chaand-raat'

  return (
    <svg
      ref={svgRef}
      aria-label="Sky"
      viewBox="0 0 1600 560"
      preserveAspectRatio="xMidYMax slice"
      className="pointer-events-none absolute inset-0 size-full touch-none"
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {/* The light source: one wide, soft glow. Behind the clouds and the
          rooftops. */}
      <defs>
        <radialGradient id="scene-body-glow">
          <stop offset="0" style={{ stopColor: 'var(--k-glow)', stopOpacity: night ? 0.35 : 1 }} />
          <stop offset="0.22" style={{ stopColor: 'var(--k-glow-wide)', stopOpacity: night ? 0.14 : 0.55 }} />
          <stop offset="0.55" style={{ stopColor: 'var(--k-glow-wide)', stopOpacity: night ? 0.05 : 0.18 }} />
          <stop offset="1" style={{ stopColor: 'var(--k-glow-wide)', stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={night ? 220 : 420} fill="url(#scene-body-glow)" aria-hidden="true" />
      <g
        ref={bodyRef}
        role="slider"
        tabIndex={0}
        aria-label={`Time of day. Drag the ${night ? 'moon' : 'sun'}, or use the arrow keys`}
        aria-valuemin={0}
        aria-valuemax={24}
        aria-valuenow={Number(t.toFixed(2))}
        aria-valuetext={formatHour(t)}
        data-egg="drag-sun"
        className="scene-body pointer-events-auto cursor-grab active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        style={{ color: 'var(--k-sun)' }}
      >
        {/* A generous invisible hit area around the disc. */}
        <circle cx={x} cy={y} r={BODY_HIT_RADIUS} fill="transparent" />
        <svg
          x={x - SIZE / 2}
          y={y - SIZE / 2}
          width={SIZE}
          height={SIZE}
          viewBox="0 0 100 100"
          aria-hidden="true"
          data-moon={night ? (crescent ? 'crescent' : 'full') : undefined}
          dangerouslySetInnerHTML={{ __html: night ? MOON : SUN }}
        />
      </g>
    </svg>
  )
}


/* Chaand raat's handwritten greeting, beside the crescent. Its own layer, in
   front of the skyline, so no tower cuts through it. */
export function EidGreeting({ track }: { track: BodyTrack }) {
  const { t } = useTheme()
  const weather = useTheme().weather as LegacyWeather
  if (weather !== 'chaand-raat') return null
  const { x, y } = bodyPosition(t, track)
  return (
    <svg viewBox="0 0 1600 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
      <text
        // Written on the side of the moon away from the headline.
        x={x > (track.x0 + track.x1) / 2 ? x - 30 : x + 30}
        y={y + 58}
        textAnchor={x > (track.x0 + track.x1) / 2 ? 'end' : 'start'}
        className="font-hand"
        style={{ fill: 'var(--weather-fairy-warm)', fontSize: 34, fontWeight: 600 }}
        aria-hidden="true"
      >
        Eid Mubarak
      </text>
    </svg>
  )
}

/* The light's path across the water: a soft column under the sun or the
   moon, on the sea between the towers, broken into a few glints. Between
   the sea and the skyline, so the towers stand in front of it. Static
   apart from following the light; the blur is baked into its filter. */
export function SeaGlint({ track }: { track: BodyTrack }) {
  const { t } = useTheme()
  const { x, y, night } = bodyPosition(t, track)
  // Brightest when the light is low over the water.
  const low = Math.max(0, Math.min(1, (y - track.zenith) / (track.horizon - track.zenith)))
  const strength = Math.min(1, (night ? 0.75 : 0.85) + low * 0.2)
  const glints = GLINTS
  return (
    <svg viewBox="0 0 1600 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
      <defs>
        <linearGradient id="scene-glint-column" x1="0" y1="392" x2="0" y2="470" gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: 'var(--k-sparkle)', stopOpacity: 0.9 }} />
          <stop offset="1" style={{ stopColor: 'var(--k-sparkle)', stopOpacity: 0 }} />
        </linearGradient>
        <filter id="scene-glint-blur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id="scene-sparkle-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="0.8" />
        </filter>
      </defs>
      <path d={`M${x - 20} 392L${x + 20} 392L${x + 56} 470L${x - 56} 470z`} fill="url(#scene-glint-column)" opacity={0.5 * strength} filter="url(#scene-glint-blur)" />
      <g opacity={strength} filter="url(#scene-sparkle-soft)">
        {glints.map(([dx, gy, gw, o], i) => (
          <rect key={i} x={x + dx * (1 + (gy - 392) / 30) - gw / 2} y={gy} width={gw} height={1.4} rx={0.7} style={{ fill: 'var(--k-sparkle)' }} opacity={o} />
        ))}
      </g>
    </svg>
  )
}
