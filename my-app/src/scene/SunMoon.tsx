import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import sunSvg from './layers/sun.svg?raw'
import moonSvg from './layers/moon.svg?raw'
import { useTheme } from '../theme/context'
import { bodyPosition, formatHour, hourAtX } from '../theme/timeOfDay'

/* Egg 1: drag the sun (or the moon) across the sky to change the time of
   day. Also a keyboard slider: arrows move half an hour, Page Up and Down two
   hours, Home and End to midnight. The dock shows the chosen time and a reset.

   It lives on its own svg with the scene's frame, so it lines up with the
   layers at every size, and travels only the right half of the sky, never
   behind the headline. */

const SIZE = 72 // scene units

/* The SVG files are 100 x 100; strip their own <svg> wrapper and nest the
   inside at the body's position. */
const inner = (svg: string) => svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'))
const SUN = inner(sunSvg)
const MOON = inner(moonSvg)

export function SunMoon() {
  const { t, setHour, weather } = useTheme()
  const svgRef = useRef<SVGSVGElement>(null)
  const dragging = useRef(false)
  const { x, y, night } = bodyPosition(t)

  const toHour = (clientX: number, clientY: number) => {
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM()
    if (!svg || !ctm) return
    const point = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse())
    setHour(hourAtX(point.x))
  }

  const onPointerDown = (e: PointerEvent<SVGGElement>) => {
    dragging.current = true
    svgRef.current?.setPointerCapture(e.pointerId)
    toHour(e.clientX, e.clientY)
  }
  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (dragging.current) toHour(e.clientX, e.clientY)
  }
  const onPointerUp = () => {
    dragging.current = false
  }

  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    const step =
      e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 0.5
      : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -0.5
      : e.key === 'PageUp' ? 2
      : e.key === 'PageDown' ? -2
      : null
    if (e.key === 'Home') return (e.preventDefault(), setHour(0))
    if (e.key === 'End') return (e.preventDefault(), setHour(23.99))
    if (step === null) return
    e.preventDefault()
    setHour(t + step)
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
      <g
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
        <circle cx={x} cy={y} r={SIZE * 0.75} fill="transparent" />
        <circle className="scene-body-ring" cx={x} cy={y} r={SIZE * 0.42} fill="none" strokeWidth="3" />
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
export function EidGreeting() {
  const { t, weather } = useTheme()
  if (weather !== 'chaand-raat') return null
  const { x, y } = bodyPosition(t)
  return (
    <svg viewBox="0 0 1600 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
      <text
        // Written on the side of the moon away from the headline.
        x={x > 1200 ? x - 30 : x + 30}
        y={y + 58}
        textAnchor={x > 1200 ? 'end' : 'start'}
        className="font-hand"
        style={{ fill: 'var(--weather-fairy-warm)', fontSize: 34, fontWeight: 600 }}
        aria-hidden="true"
      >
        Eid Mubarak
      </text>
    </svg>
  )
}
