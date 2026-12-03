import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import sunSvg from './layers/sun.svg?raw'
import moonSvg from './layers/moon.svg?raw'
import { useEggs } from '../eggs/context'
import { useTheme } from '../theme/context'
import { bodyPosition, formatHour, hourAtX, BODY_HIT_RADIUS, type BodyTrack } from '../theme/timeOfDay'

/* Egg 1: drag the sun (or the moon) across the sky to change the time of
   day. Also a keyboard slider: arrows move half an hour, Page Up and Down two
   hours, Home and End to midnight. The dock shows the chosen time and a reset.

   It lives on its own svg with the scene's frame, so it lines up with the
   layers at every size, and travels only the right half of the sky, never
   behind the headline. */

const SIZE = 72 // scene units

/* Sparkle on the water under the light: [offset from the light's x at the
   horizon, y, width, opacity], fanning wider toward the shore. */
const GLINTS: [number, number, number, number][] = Array.from({ length: 46 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1
  const y = 362 + r(1) ** 1.4 * 44
  return [(r(2) - 0.5) * 60, y, 4 + r(3) * 18, 0.35 + r(4) * 0.6]
})

/* The sun's rays: angle (deg), length and width at the sun, in scene units. */
const RAYS: [number, number, number][] = [
  [-170, 340, 10], [-150, 260, 7], [-128, 300, 9], [-104, 220, 6], [-80, 280, 9], [-56, 240, 7],
  [-34, 320, 10], [-12, 260, 7], [10, 300, 9], [34, 220, 6], [58, 260, 8], [82, 200, 6],
  [106, 240, 7], [130, 280, 9], [154, 230, 7],
]

/* The SVG files are 100 x 100; strip their own <svg> wrapper and nest the
   inside at the body's position. */
const inner = (svg: string) => svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'))
const SUN = inner(sunSvg)
const MOON = inner(moonSvg)

export function SunMoon({ track }: { track: BodyTrack }) {
  const { t, setHour, weather } = useTheme()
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
      {/* The light source: a wide, soft glow, and by day long rays fanning
          out from the sun (static; their softness is baked into a filter).
          Behind the clouds and the skyline. */}
      <defs>
        <radialGradient id="scene-body-glow">
          <stop offset="0" style={{ stopColor: 'var(--k-glow)', stopOpacity: night ? 0.35 : 0.85 }} />
          <stop offset="0.25" style={{ stopColor: 'var(--k-glow-wide)', stopOpacity: night ? 0.14 : 0.4 }} />
          <stop offset="1" style={{ stopColor: 'var(--k-glow-wide)', stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id="scene-ray" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--k-sparkle)', stopOpacity: 0.7 }} />
          <stop offset="1" style={{ stopColor: 'var(--k-sparkle)', stopOpacity: 0 }} />
        </linearGradient>
        <filter id="scene-ray-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <circle cx={x} cy={y} r={night ? 200 : 360} fill="url(#scene-body-glow)" aria-hidden="true" />
      {!night && (
        <g filter="url(#scene-ray-soft)" aria-hidden="true" opacity={0.55}>
          {RAYS.map(([angle, length, width], i) => (
            <path
              key={i}
              d={`M0 ${-width / 2}L${length} -1L${length} 1L0 ${width / 2}z`}
              transform={`translate(${x} ${y}) rotate(${angle})`}
              fill="url(#scene-ray)"
            />
          ))}
        </g>
      )}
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
        style={{ color: 'var(--scene-sun)' }}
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
  const { t, weather } = useTheme()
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
        <linearGradient id="scene-glint-column" x1="0" y1="360" x2="0" y2="430" gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: 'var(--k-sparkle)', stopOpacity: 0.9 }} />
          <stop offset="1" style={{ stopColor: 'var(--k-sparkle)', stopOpacity: 0 }} />
        </linearGradient>
        <filter id="scene-glint-blur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id="scene-sparkle-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="0.5" />
        </filter>
      </defs>
      <path d={`M${x - 24} 360L${x + 24} 360L${x + 70} 430L${x - 70} 430z`} fill="url(#scene-glint-column)" opacity={0.5 * strength} filter="url(#scene-glint-blur)" />
      <g opacity={strength} filter="url(#scene-sparkle-soft)">
        {glints.map(([dx, gy, gw, o], i) => (
          <rect key={i} x={x + dx * (1 + (gy - 360) / 30) - gw / 2} y={gy} width={gw} height={1.4} rx={0.7} style={{ fill: 'var(--k-sparkle)' }} opacity={o} />
        ))}
      </g>
    </svg>
  )
}
