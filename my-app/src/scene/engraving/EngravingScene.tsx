import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useEggs } from '../../eggs/context'
import { useMediaQuery } from '../layout'
import { useTheme } from '../../theme/context'
import { bodyPosition, formatHour, hourAtX, BODY_HIT_RADIUS, type BodyTrack } from '../../theme/timeOfDay'
import { BODY_TRACK_NARROW, BODY_TRACK_WIDE, CLOCK_FACES, COMPACT_QUERY, SCENE_H, SCENE_W, WASH_AREAS, WINDOWS } from './config'
import { InkEggs } from './InkEggs'
import { SKYLINE_PATH } from './skyline.gen'

/* The hero scene: an engraving of Karachi rooftops around a clock tower.

   Layers, back to front, all in one 2172 x 724 frame anchored to the band's
   bottom (it crops the sky on very wide screens and the sides on phones):
   1. The paper: the page's own --bg, so the band has no edge.
   2. Colour mode only: watercolour washes (sky, trees, rooftops, the
      tower's stone, lit windows at night) under the lines.
   3. The engraving's lines: a block of --ink-line painted through an
      ink-only mask (ink.webp, from scripts/generate-engraving.py), so the
      line colour follows the theme.
   4. Drawn in code, in the same ink: the clock's hands (Karachi time), the
      sun or moon, and the eggs (InkEggs).
   Paper grain and the bottom fade are masks and tokens (index.css). */

const VIEWBOX = `0 0 ${SCENE_W} ${SCENE_H}`

export function EngravingScene({ className = '' }: { className?: string }) {
  const { night, style } = useTheme()
  const compact = useMediaQuery(COMPACT_QUERY)
  const track = compact ? BODY_TRACK_NARROW : BODY_TRACK_WIDE

  return (
    <div className={`engraving ${className}`} data-night={night} data-style={style} role="presentation">
      <div className="engraving-frame">
        <Washes night={night} />
        <div aria-hidden="true" className="engraving-ink absolute inset-0" />
        <svg viewBox={VIEWBOX} className="absolute inset-0 size-full overflow-visible" aria-label="Rooftops around the clock tower">
          <ClockHands />
          <InkEggs compact={compact} night={night} />
          <InkBody track={track} night={night} />
        </svg>
      </div>
      <div aria-hidden="true" className="engraving-grain pointer-events-none absolute inset-0" />
    </div>
  )
}

/* ---- Watercolour washes (Colour mode) ---------------------------------- */

function Washes({ night }: { night: boolean }) {
  const { trees, palm, tower } = WASH_AREAS
  return (
    <svg viewBox={VIEWBOX} aria-hidden="true" className="engraving-washes absolute inset-0 size-full">
      <defs>
        {/* Watercolour edges: the shape is pushed about by low-frequency
            noise, softened a touch, then its pigment is made uneven by a
            finer noise. Static: rendered once. */}
        <filter id="wash-edge" x="-5%" y="-10%" width="110%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="3" seed="4" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="22" xChannelSelector="R" yChannelSelector="G" result="moved" />
          <feGaussianBlur in="moved" stdDeviation="1.6" result="soft" />
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="9" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0.55" result="pigment" />
          <feComposite in="soft" in2="pigment" operator="in" />
        </filter>
        <linearGradient id="wash-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--wash-sky)', stopOpacity: 0.85 }} />
          <stop offset="0.75" style={{ stopColor: 'var(--wash-sky)', stopOpacity: 0.25 }} />
          <stop offset="1" style={{ stopColor: 'var(--wash-sky)', stopOpacity: 0 }} />
        </linearGradient>
        <clipPath id="wash-built">
          <path d={SKYLINE_PATH} />
        </clipPath>
      </defs>
      <g filter="url(#wash-edge)">
        <rect x={-40} y={-40} width={SCENE_W + 80} height={600} fill="url(#wash-sky)" />
        <g clipPath="url(#wash-built)">
          <path d={SKYLINE_PATH} style={{ fill: 'var(--wash-roof)' }} />
          <rect x={0} y={440} width={420} height={300} style={{ fill: 'var(--wash-roof-2)' }} />
          <rect x={1250} y={520} width={380} height={220} style={{ fill: 'var(--wash-roof-2)' }} />
          <rect x={tower.x} y={tower.y} width={tower.w} height={tower.h} style={{ fill: 'var(--wash-stone)' }} />
          {trees.map((t) => (
            <ellipse key={t.cx} {...t} style={{ fill: 'var(--wash-tree)' }} />
          ))}
          <ellipse {...palm} style={{ fill: 'var(--wash-tree)' }} />
        </g>
        {night &&
          WINDOWS.map(([x, y, w, h]) => <rect key={x} x={x} y={y} width={w} height={h} style={{ fill: 'var(--wash-window)' }} />)}
      </g>
    </svg>
  )
}

/* ---- The clock's hands, in Karachi time -------------------------------- */

function karachiNow() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date())
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  return { h: get('hour'), m: get('minute') }
}

function ClockHands() {
  // Client only: a pre-rendered page would freeze the build's time.
  const [time, setTime] = useState<{ h: number; m: number } | null>(null)
  useEffect(() => {
    let timer = 0
    const tick = () => {
      setTime(karachiNow())
      timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000))
    }
    tick()
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <g aria-hidden="true" style={{ stroke: 'var(--ink-line)' }} fill="none" strokeLinecap="round">
      {CLOCK_FACES.map((face) => {
        const { cx, cy, r } = face
        const ticks = face.ticks
          ? Array.from({ length: 12 }, (_, k) => {
              const a = (k * Math.PI) / 6
              const r0 = k % 3 === 0 ? r - 5 : r - 3.5
              return `M${cx + Math.sin(a) * r0} ${cy - Math.cos(a) * r0}L${cx + Math.sin(a) * (r - 0.8)} ${cy - Math.cos(a) * (r - 0.8)}`
            }).join('')
          : ''
        const reach = face.ticks ? r - 5 : r - 4
        const hand = (turns: number, len: number) =>
          `M${cx} ${cy}L${cx + Math.sin(turns * 2 * Math.PI) * len} ${cy - Math.cos(turns * 2 * Math.PI) * len}`
        return (
          <g key={cx}>
            {ticks && <path d={ticks} strokeWidth={1.3} />}
            {time && (
              <>
                <path d={hand(((time.h % 12) + time.m / 60) / 12, reach * 0.62)} strokeWidth={2.2} />
                <path d={hand(time.m / 60, reach)} strokeWidth={1.5} />
                <circle cx={cx} cy={cy} r={1.8} style={{ fill: 'var(--ink-line)' }} stroke="none" />
              </>
            )}
          </g>
        )
      })}
    </g>
  )
}

/* ---- The sun or the moon (egg 1: drag it) ------------------------------ */

function InkBody({ track, night }: { track: BodyTrack; night: boolean }) {
  const { t, setHour } = useTheme()
  const { markFound } = useEggs()
  const ref = useRef<SVGGElement>(null)
  const dragging = useRef(false)
  const moved = useRef(false)
  const { x, y } = bodyPosition(t, track)

  const toHour = (e: PointerEvent<SVGGElement>) => {
    const ctm = ref.current?.ownerSVGElement?.getScreenCTM()
    if (!ctm) return
    setHour(hourAtX(new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse()).x, track))
  }
  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    const step = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5, PageUp: 2, PageDown: -2 }[e.key]
    if (step === undefined) return
    e.preventDefault()
    setHour(t + step)
    markFound('drag-sun', ref.current)
  }

  const r = night ? 26 : 30
  const hatch = Array.from({ length: 7 }, (_, k) => {
    const yy = y + 4 + k * 3.8
    const half = Math.sqrt(Math.max(0, r * r - (yy - y) ** 2))
    return `M${x - half * (night ? -0.1 : 0.2)} ${yy}H${x + half}`
  }).join('')
  const rays = Array.from({ length: 16 }, (_, k) => {
    const a = (k * Math.PI) / 8
    const r0 = r + 6
    const r1 = r0 + (k % 2 ? 9 : 16)
    return `M${x + Math.cos(a) * r0} ${y + Math.sin(a) * r0}L${x + Math.cos(a) * r1} ${y + Math.sin(a) * r1}`
  }).join('')

  return (
    <g
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={`Time of day. Drag the ${night ? 'moon' : 'sun'}, or use the arrow keys`}
      aria-valuemin={0}
      aria-valuemax={24}
      aria-valuenow={Number(t.toFixed(2))}
      aria-valuetext={formatHour(t)}
      data-egg="drag-sun"
      className="scene-body cursor-grab touch-none active:cursor-grabbing"
      onPointerDown={(e) => {
        dragging.current = true
        moved.current = false
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (!dragging.current) return
        moved.current = true
        toHour(e)
      }}
      onPointerUp={() => {
        if (dragging.current && moved.current) markFound('drag-sun', ref.current)
        dragging.current = false
      }}
      onKeyDown={onKeyDown}
    >
      <circle cx={x} cy={y} r={BODY_HIT_RADIUS} fill="transparent" />
      <g fill="none" style={{ stroke: 'var(--ink-line)' }} strokeLinecap="round">
        <circle cx={x} cy={y} r={r + 22} className="engraving-body-wash" style={{ fill: 'var(--wash-sun)' }} stroke="none" opacity={night ? 0.12 : 0.3} />
        {!night && <path d={rays} strokeWidth={1.4} />}
        <circle cx={x} cy={y} r={r} style={{ fill: 'var(--ink-paper)' }} strokeWidth={1.8} />
        <circle cx={x} cy={y} r={r} className="engraving-body-wash" style={{ fill: 'var(--wash-sun)' }} stroke="none" opacity={night ? 0.35 : 0.85} />
        <path d={hatch} strokeWidth={0.9} />
        {night && (
          <path
            d={`M${x - 9} ${y - 8}a4 3 0 1 0 0.1 0M${x + 6} ${y - 12}a2.5 2 0 1 0 0.1 0M${x - 2} ${y + 2}a3 2.4 0 1 0 0.1 0`}
            strokeWidth={1}
          />
        )}
      </g>
    </g>
  )
}
