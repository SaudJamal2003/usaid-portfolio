import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useEggs } from '../../eggs/context'
import { useMediaQuery } from '../layout'
import { useTheme } from '../../theme/context'
import { bodyPosition, formatHour, hourAtX, BODY_HIT_RADIUS, SUNRISE, SUNSET, type BodyTrack } from '../../theme/timeOfDay'
import type { Weather } from '../../theme/weather'
import { BODY_TRACK_NARROW, BODY_TRACK_WIDE, CLOCK_FACES, COMPACT_QUERY, EGG_IDS, PALM, pivot, SCENE_H, SCENE_W, WASH_AREAS } from './config'
import { below, ClearanceContext, useClearance, useMeasuredClearance, type Clearance } from './clearance'
import { EggButton } from './EggButton'
import { Blackout, InkEggs } from './InkEggs'
import { hazeMask, WIPE_WIDTH } from './haze'
import { CeilingFan, HazeWipe, HicksPigeons, Puddle, WashingLine } from './MoreEggs'
import { TouchHitsContext, useTouchHits } from './touchHits'
import { SKYLINE_PATH } from './skyline.gen'

/* The hero scene: an engraving of Karachi rooftops around a clock tower.

   Layers, back to front, all in one 2172 x 724 frame anchored to the band's
   bottom (it crops the sky on very wide screens and the sides on phones):
   1. The paper: the page's own --bg, so the band has no edge.
   2. Colour mode only: watercolour washes (sky, trees, rooftops, the
      tower's stone) under the lines.
   3. The engraving's lines: a block of --ink-line painted through an
      ink-only mask (ink.webp, from scripts/generate-engraving.py), so the
      line colour follows the theme.
   4. The palm's crown, a second copy of the lines clipped to it, which
      only shows (and sways) while the palm egg plays.
   5. Haze, a paper veil over the far buildings (weather).
   6. Drawn in code, in the same ink: monsoon clouds, the clock's hands
      (Karachi time), the eggs (InkEggs, MoreEggs), the blackout, the
      ceiling fan and the sun.
   7. Monsoon rain, a hatched sheet over everything.
   Paper grain and the bottom fade are masks and tokens (index.css).

   Phones see the middle of the frame (the tower) and can swipe sideways to
   the rest: the band is a horizontal scroller there. It opens centred with
   no script (a snap point on the tower), then lets go of the snap. */

const VIEWBOX = `0 0 ${SCENE_W} ${SCENE_H}`

export function EngravingScene({ className = '' }: { className?: string }) {
  const { style, weather } = useTheme()
  const compact = useMediaQuery(COMPACT_QUERY)
  const track = compact ? BODY_TRACK_NARROW : BODY_TRACK_WIDE
  const ref = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const [free, setFree] = useState(false)
  // Where the header bar covers the scene: the sky's eggs keep out of it.
  const clearance = useMeasuredClearance(frame, compact)
  // Touch screens: egg hit areas of at least 44px (touchHits.ts).
  const touchHits = useTouchHits(useMediaQuery('(pointer: coarse)'), clearance)
  // The haze wiped so far (one SVG path), for this weather only.
  const [wiped, setWiped] = useState({ weather, path: '' })
  const wipe = wiped.weather === weather ? wiped.path : ''
  const addWipe = useCallback((part: string) => setWiped((w) => ({ weather, path: (w.weather === weather ? w.path : '') + part })), [weather])
  const hazeStyle = wipe ? { maskImage: hazeMask(wipe), WebkitMaskImage: hazeMask(wipe), maskSize: '100% 100%', WebkitMaskSize: '100% 100%' } : undefined

  // Phones: open centred on the tower (the snap does that before any
  // script), then release the snap so the band scrolls freely.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !compact) return
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
    setFree(true)
  }, [compact])

  return (
    <div ref={ref} className={`engraving ${className}`} data-style={style} data-weather={weather} data-pan={free ? 'free' : undefined} role="presentation">
      <div ref={frame} className="engraving-frame">
        <span aria-hidden="true" className="engraving-snap" />
        <Washes />
        <div aria-hidden="true" className="engraving-ink absolute inset-0" />
        <PalmCrown />
        <div aria-hidden="true" className="engraving-haze pointer-events-none absolute inset-0" style={hazeStyle} />
        <svg viewBox={VIEWBOX} className="absolute inset-0 size-full overflow-visible" aria-label="Rooftops around the clock tower">
          <ClearanceContext.Provider value={clearance}>
            <TouchHitsContext.Provider value={touchHits}>
              <WeatherInk weather={weather} wipe={wipe} />
              {weather === 'haze' && <HazeWipe path={wipe} add={addWipe} />}
              <Clock />
              <Palm />
              <InkEggs compact={compact} />
              <HicksPigeons />
              <WashingLine />
              {weather === 'monsoon' && <Puddle />}
              <Blackout />
              <CeilingFan />
              <InkBody track={track} />
            </TouchHitsContext.Provider>
          </ClearanceContext.Provider>
        </svg>
        <div aria-hidden="true" className="engraving-rain pointer-events-none absolute inset-x-0" />
        <div aria-hidden="true" className="engraving-grain pointer-events-none absolute inset-0" />
      </div>
    </div>
  )
}

/* ---- Weather, in ink -------------------------------------------------- */

/* Monsoon: heavy clouds, densely hatched, low over the roofs (the rain
   itself is a CSS sheet, .engraving-rain). Haze: long pale wisps across the
   far buildings, over the paper veil (.engraving-haze). Clear: nothing. */
const CLOUDS = [
  { x: 330, y: 150, w: 230 },
  { x: 1640, y: 142, w: 270 },
  { x: 1990, y: 196, w: 190 },
]

function cloudPath(x: number, y: number, w: number) {
  const h = w * 0.3
  const l = x - w / 2
  const r = x + w / 2
  return `M${l} ${y + h * 0.35}Q${l - 10} ${y - h * 0.1} ${l + w * 0.14} ${y - h * 0.15}Q${l + w * 0.2} ${y - h * 0.75} ${l + w * 0.42} ${y - h * 0.55}Q${l + w * 0.56} ${y - h * 1.05} ${l + w * 0.74} ${y - h * 0.5}Q${r + 4} ${y - h * 0.5} ${r - w * 0.04} ${y + h * 0.05}Q${r + 8} ${y + h * 0.4} ${r - w * 0.1} ${y + h * 0.45}Z`
}

function WeatherInk({ weather, wipe }: { weather: Weather; wipe: string }) {
  if (weather === 'monsoon') {
    return (
      <g aria-hidden="true" className="engraving-clouds">
        <defs>
          {CLOUDS.map((c, i) => (
            <clipPath key={i} id={`cloud-${i}`}>
              <path d={cloudPath(c.x, c.y, c.w)} />
            </clipPath>
          ))}
        </defs>
        {CLOUDS.map((c, i) => {
          const h = c.w * 0.3
          const hatch = Array.from({ length: Math.ceil((h * 1.6) / 3.2) }, (_, k) => {
            const yy = c.y - h + k * 3.2
            return `M${c.x - c.w / 2 - 12} ${yy}h${c.w + 24}`
          }).join('')
          return (
            <g key={i}>
              <path d={cloudPath(c.x, c.y, c.w)} style={{ fill: 'var(--ink-paper)', stroke: 'var(--ink-line)' }} strokeWidth={1.6} />
              <g clipPath={`url(#cloud-${i})`}>
                {/* Denser toward the cloud's belly, like the engraving's shading. */}
                <path d={hatch} style={{ stroke: 'var(--ink-line)' }} strokeWidth={0.8} opacity={0.75} />
                <path d={cloudPath(c.x + 6, c.y + h * 0.28, c.w * 0.9)} style={{ fill: 'var(--ink-line)' }} opacity={0.16} />
              </g>
            </g>
          )
        })}
      </g>
    )
  }
  if (weather === 'haze') {
    const wisps = [
      [120, 372, 520],
      [760, 340, 620],
      [1380, 380, 560],
      [300, 456, 460],
      [1500, 470, 640],
      [880, 500, 380],
    ]
    // The wisps are wiped away with the veil (HazeWipe).
    return (
      <g aria-hidden="true" style={{ stroke: 'var(--ink-line)' }} fill="none" strokeLinecap="round" opacity={0.35} mask={wipe ? 'url(#haze-wiped)' : undefined}>
        {wipe && (
          <defs>
            <filter id="haze-wiped-soft" filterUnits="userSpaceOnUse" x={0} y={0} width={SCENE_W} height={SCENE_H}>
              <feGaussianBlur stdDeviation="14" />
            </filter>
            <mask id="haze-wiped" maskUnits="userSpaceOnUse" x={0} y={0} width={SCENE_W} height={SCENE_H}>
              <rect width={SCENE_W} height={SCENE_H} fill="white" stroke="none" />
              <path d={wipe} fill="none" stroke="black" strokeWidth={WIPE_WIDTH} strokeLinecap="round" strokeLinejoin="round" filter="url(#haze-wiped-soft)" />
            </mask>
          </defs>
        )}
        {wisps.map(([x, y, w]) => (
          <path key={`${x}-${y}`} d={`M${x} ${y}q${w * 0.25} -6 ${w * 0.5} 0t${w * 0.5} 0`} strokeWidth={1} strokeDasharray="28 10 6 12" />
        ))}
      </g>
    )
  }
  return null
}
/* ---- Watercolour washes (Colour mode) ---------------------------------- */

function Washes() {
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
      </g>
    </svg>
  )
}

/* ---- 10. The clock tower ---------------------------------------------- */

function karachiNow() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date())
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  return { h: get('hour'), m: get('minute') }
}

function karachiLabel({ h, m }: { h: number; m: number }) {
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'} in Karachi`
}

/* The tower's clock stands at twelve until someone clicks it: then both
   faces' hands sweep round to the real time in Karachi, a note says what
   time that is, and from then on the clock keeps time. */
function Clock() {
  const [time, setTime] = useState<{ h: number; m: number } | null>(null)
  const [turns, setTurns] = useState(0)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const start = () => {
    window.clearTimeout(timer.current)
    const tick = () => {
      setTime(karachiNow())
      timer.current = window.setTimeout(tick, 60_000 - (Date.now() % 60_000))
    }
    tick()
    setTurns((n) => n + 1)
  }

  const minuteDeg = time ? turns * 720 + time.m * 6 : 0
  const hourDeg = time ? turns * 360 + (time.h % 12) * 30 + time.m / 2 : 0
  const [left, right] = CLOCK_FACES
  return (
    <EggButton id={EGG_IDS.clock} label="Clock tower: set the time" hit={[left.cx - left.r - 8, left.cy - left.r - 10, right.cx - left.cx + left.r + right.r + 16, left.r * 2 + 20]} ms={3400} onPlay={start}>
      <g style={{ stroke: 'var(--ink-line)' }} fill="none" strokeLinecap="round">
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
          return (
            <g key={cx}>
              {ticks && <path d={ticks} strokeWidth={1.3} />}
              <g className="ie-clock-hand" style={{ ...pivot(cx, cy), transform: `rotate(${hourDeg}deg)` }}>
                <path d={`M${cx} ${cy}V${cy - reach * 0.62}`} strokeWidth={2.2} />
              </g>
              <g className="ie-clock-hand" style={{ ...pivot(cx, cy), transform: `rotate(${minuteDeg}deg)` }}>
                <path d={`M${cx} ${cy}V${cy - reach}`} strokeWidth={1.5} />
              </g>
              <circle cx={cx} cy={cy} r={1.8} style={{ fill: 'var(--ink-line)' }} stroke="none" />
            </g>
          )
        })}
      </g>
      {time && (
        <text x={1008} y={396} textAnchor="end" transform="rotate(-4 1008 396)" className="ie-hand ie-note ie-clock-note" style={{ fill: 'var(--ink-line)', fontSize: 28 }}>
          {karachiLabel(time)}
        </text>
      )}
    </EggButton>
  )
}

/* ---- 11. The palm --------------------------------------------------------- */

const pct = (x: number, y: number) => `${((x / SCENE_W) * 100).toFixed(3)}% ${((y / SCENE_H) * 100).toFixed(3)}%`
const CROWN_CLIP = `polygon(${PALM.crown.map(([x, y]) => pct(x, y)).join(', ')})`

/* The crown that sways: the engraving's own lines, clipped to the crown.
   Hidden at rest; while the palm egg plays (or hints) a paper patch covers
   the printed crown and this copy rocks on the trunk. */
function PalmCrown() {
  const style = { clipPath: CROWN_CLIP, transformOrigin: pct(PALM.pivot.x, PALM.pivot.y) }
  return (
    <>
      <div aria-hidden="true" className="engraving-palm-patch pointer-events-none absolute inset-0" style={{ clipPath: CROWN_CLIP }} />
      <div aria-hidden="true" className="engraving-ink engraving-palm pointer-events-none absolute inset-0" style={style} />
    </>
  )
}

/* Click: the palm shakes, its fronds rustle, and a kite that was stuck in
   it drops out and lands on the roof below. */
function Palm() {
  const { x, y } = PALM.stuckKite
  const outline = `M${PALM.crown.map(([px, py]) => `${px} ${py}`).join('L')}Z`
  const rustle = [
    [1652, 452, -1],
    [1968, 404, 1],
    [1790, 296, 0],
    [1940, 540, 1],
  ]
  return (
    <EggButton id={EGG_IDS.palm} label="Shake the palm" hit={outline} ms={4000}>
      <g className="ie-rustle" style={{ stroke: 'var(--ink-line)' }} fill="none" strokeLinecap="round" strokeWidth={1.2}>
        {rustle.map(([rx, ry, side]) => (
          <path key={rx} d={side === 0 ? `M${rx - 8} ${ry - 4}q8 -6 16 0M${rx - 12} ${ry - 10}q12 -8 24 0` : `M${rx} ${ry - 8}q${6 * side} 8 0 16M${rx + 6 * side} ${ry - 12}q${8 * side} 12 0 24`} />
        ))}
      </g>
      <g className="ie-stuck-kite egg-wiggle" style={pivot(x, y)}>
        <g style={{ stroke: 'var(--ink-line)' }} strokeLinecap="round" strokeLinejoin="round" fill="none" transform={`rotate(28 ${x} ${y})`}>
          <path d={`M${x} ${y - 16}L${x + 12} ${y - 1}L${x} ${y + 16}L${x - 12} ${y - 1}Z`} style={{ fill: 'var(--ink-paper)' }} strokeWidth={1.5} />
          <path d={`M${x} ${y - 16}V${y + 16}M${x - 12} ${y - 1}H${x + 12}`} strokeWidth={0.9} />
          <path d={`M${x} ${y + 16}c4 6 -4 10 0 16s-4 10 0 14`} strokeWidth={1} />
        </g>
      </g>
    </EggButton>
  )
}

/* ---- The sun (egg 1: drag it) ------------------------------------------ */

/** The sun's track, lowered (never raised) so the whole grab area stays
    clear of the header bar; the horizon goes down with it if it must. */
function fitTrack(track: BodyTrack, c: Clearance): BodyTrack {
  const r = BODY_HIT_RADIUS
  const zenith = track.zenith + Math.max(0, below(c, track.x0 - r, track.x1 + r, track.zenith - r))
  return { ...track, zenith, horizon: Math.max(track.horizon, zenith + 60) }
}

function InkBody({ track: drawn }: { track: BodyTrack }) {
  const { t, setHour } = useTheme()
  const track = fitTrack(drawn, useClearance())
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

  const r = 30
  const hatch = Array.from({ length: 7 }, (_, k) => {
    const yy = y + 4 + k * 3.8
    const half = Math.sqrt(Math.max(0, r * r - (yy - y) ** 2))
    return `M${x - half * 0.2} ${yy}H${x + half}`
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
      aria-label="Time of day. Drag the sun, or use the arrow keys"
      aria-valuemin={SUNRISE}
      aria-valuemax={SUNSET}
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
        <circle cx={x} cy={y} r={r + 22} className="engraving-body-wash" style={{ fill: 'var(--wash-sun)' }} stroke="none" opacity={0.3} />
        <path d={rays} strokeWidth={1.4} />
        <circle cx={x} cy={y} r={r} style={{ fill: 'var(--ink-paper)' }} strokeWidth={1.8} />
        <circle cx={x} cy={y} r={r} className="engraving-body-wash" style={{ fill: 'var(--wash-sun)' }} stroke="none" opacity={0.85} />
        <path d={hatch} strokeWidth={0.9} />
      </g>
    </g>
  )
}
