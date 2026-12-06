import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { useEggs } from '../../eggs/context'
import { below, useClearance } from './clearance'
import { EggButton } from './EggButton'
import { Hand } from './Hand'
import { INK, LINE, PAPER } from './inkStyle'
import { EGG_IDS, MORE_SPOTS, SCENE_W, pivot } from './config'

/* The four later eggs, drawn like the rest (InkEggs.tsx): the pigeons
   (Hick's law), the washing line, the monsoon puddle and the haze wipe.
   The ceiling fan is part of load shedding: it has no button of its own,
   and winds down while that egg plays (sketch.css). */

const vars = (v: Record<string, string>) => v as CSSProperties

/* ---- 13. Hick's law: the pigeons ----------------------------------------- */

/** Where pigeon i settles in the sky: the same curve, larger, right of the
    tower. y = a - b log2(i + 1), so the flock climbs fast, then levels. */
const skySpot = (i: number) => [1232 + 46 * i, 340 - 46 * Math.log2(i + 1)] as const

/** A pigeon facing right, its feet at 0 0. */
function Pigeon({ delay }: { delay: number }) {
  return (
    <g {...LINE}>
      <path d="M-11 -5L-6 -6Q-3 -10 3 -9Q4 -13 7.5 -13Q10.5 -13 10.5 -10L13 -9L10.4 -8.4Q9.5 -5 5 -3Q-1 0 -6 -3Z" style={PAPER} strokeWidth={1.3} />
      <path d="M5 -9.5Q6 -7 5.5 -4.5" strokeWidth={0.7} />
      <path className="ie-pwing" d="M-6 -5.5Q-1 -11 5 -7.5Q0 -4.5 -6 -5.5Z" style={{ ...PAPER, animationDelay: `${delay}ms` }} strokeWidth={1} />
      <path d="M0 -2.5V0M2.5 -3V0" strokeWidth={1} />
      <circle cx={8.2} cy={-11} r={0.8} style={INK} stroke="none" />
    </g>
  )
}

/* Seven pigeons sit on the tower's ledges along the curve. Clicked, they
   lift off along it, settle as the same curve in the sky, and the name is
   written under them; then they are back on the ledges. */
export function HicksPigeons() {
  // The top of the hit area stays below the header bar.
  const top = 240 + below(useClearance(), 1008, 1140, 240)
  return (
    <EggButton id={EGG_IDS.pigeons} label="Pigeons on the clock tower" hit={[1008, top, 132, 386 - top]} ms={6200}>
      <g className="egg-wiggle" style={pivot(1074, 320)}>
        {MORE_SPOTS.pigeons.map(([x, y], i) => {
          const [sx, sy] = skySpot(i)
          return (
            <g key={x} className="ie-pigeon" style={vars({ '--dx': `${sx - x}px`, '--dy': `${sy - y}px`, animationDelay: `${i * 90}ms` })}>
              <g transform={`translate(${x} ${y}) scale(0.9)`}>
                <Pigeon delay={i * 90} />
              </g>
            </g>
          )
        })}
      </g>
      <Hand x={1424} y={298} size={32} rotate={-4} className="ie-note ie-hicks">
        Hick&apos;s law
      </Hand>
    </EggButton>
  )
}

/* ---- 14. The washing line ------------------------------------------------- */

const SHIRT = 'M-10 0L-4 -1Q0 3 4 -1L10 0L15 7L11 10L9 7L9 22L-9 22L-9 7L-11 10L-15 7Z'

/* A gust comes over the roof: the towel swings, the shirt flaps, comes off
   its pegs and is carried away over the city; then it is back on the line. */
export function WashingLine() {
  const { x0, x1, roof } = MORE_SPOTS.washing
  const top = roof - 30
  const lineY = (x: number) => {
    const t = (x - (x0 + x1) / 2) / ((x1 - x0) / 2)
    return top + 2 + 9 * (1 - t * t)
  }
  const sx = 559
  const sy = lineY(sx)
  const t0 = 586
  const t1 = 604
  return (
    <EggButton id={EGG_IDS.washing} label="Washing line" hit={[x0 - 14, top - 6, x1 - x0 + 28, roof - top + 10]} ms={5200}>
      <g {...LINE}>
        <path className="ie-gust" d={`M${x0 - 90} ${top - 4}q30 -8 60 -2t58 -4`} strokeWidth={1.1} pathLength={1} />
        <path className="ie-gust" style={{ animationDelay: '220ms' }} d={`M${x0 - 70} ${top + 14}q26 -6 52 -1t50 -3`} strokeWidth={0.9} pathLength={1} />
        <path d={`M${x0} ${roof}V${top}M${x1} ${roof}V${top}M${x0 - 4} ${top + 2}h8M${x1 - 4} ${top + 2}h8`} strokeWidth={1.6} />
        <path d={`M${x0} ${top + 2}Q${(x0 + x1) / 2} ${top + 20} ${x1} ${top + 2}`} strokeWidth={0.9} />
        <g className="ie-towel egg-wiggle" style={pivot((t0 + t1) / 2, lineY((t0 + t1) / 2))}>
          <path d={`M${t0} ${lineY(t0)}L${t1} ${lineY(t1)}L${t1 + 1} ${lineY(t1) + 20}L${t0 - 1} ${lineY(t0) + 22}Z`} style={PAPER} strokeWidth={1.2} />
          <path d={`M${t0} ${lineY(t0) + 15}L${t1 + 1} ${lineY(t1) + 14}M${t0} ${lineY(t0) + 18}L${t1 + 1} ${lineY(t1) + 17}`} strokeWidth={0.8} />
        </g>
        <path d={`M${sx - 7} ${sy - 3}v6M${sx + 7} ${sy - 3}v6`} strokeWidth={1.4} />
        <g className="ie-shirt" style={pivot(sx, sy)}>
          <g transform={`translate(${sx} ${sy})`}>
            <path d={SHIRT} style={PAPER} strokeWidth={1.3} />
            <path d="M-6 9V20M-3 9V20M0 9V20M3 9V20M6 9V20" strokeWidth={0.6} />
            <path d="M0 2V12" strokeWidth={0.9} />
          </g>
        </g>
      </g>
    </EggButton>
  )
}

/* ---- 15. The monsoon puddle ------------------------------------------------ */

const DROPS = [
  [-34, -26],
  [-22, -42],
  [-10, -52],
  [2, -58],
  [14, -50],
  [26, -40],
  [38, -24],
]

/* Only while it rains. Clicked: it splashes, drops fly up and fall back,
   rings spread. */
export function Puddle() {
  const { x, y } = MORE_SPOTS.puddle
  return (
    <EggButton id={EGG_IDS.puddle} label="Puddle: splash" hit={[x - 56, y - 40, 112, 52]} ms={2200}>
      <g {...LINE}>
        <ellipse className="egg-wiggle" cx={x} cy={y} rx={48} ry={7} style={{ ...PAPER, ...pivot(x, y) }} strokeWidth={1.4} />
        <path d={`M${x - 34} ${y + 1}h18M${x - 8} ${y - 2}h22M${x + 20} ${y + 2}h14`} strokeWidth={0.8} />
        <ellipse cx={x - 20} cy={y} rx={6} ry={1.5} strokeWidth={0.8} />
        <ellipse cx={x + 17} cy={y + 1} rx={4} ry={1} strokeWidth={0.8} />
        {[0, 260].map((delay) => (
          <ellipse key={delay} className="ie-splash-ring" cx={x} cy={y} rx={22} ry={3.5} style={{ ...pivot(x, y), animationDelay: `${delay}ms` }} strokeWidth={1.5} />
        ))}
        <path className="ie-splash-crown" d={`M${x - 9} ${y - 3}l-9 -14M${x - 3} ${y - 4}l-3 -19M${x + 3} ${y - 4}l3 -19M${x + 9} ${y - 3}l9 -14`} strokeWidth={1.8} />
        {DROPS.map(([dx, dy], i) => (
          <g key={dx} className="ie-splash-drop" style={vars({ '--dx': `${dx}px`, '--dy': `${dy}px`, animationDelay: `${i * 30}ms` })}>
            <path d={`M${x} ${y - 10}q-3.6 6 0 8.4q3.6 -2.4 0 -8.4Z`} style={PAPER} strokeWidth={1.3} />
          </g>
        ))}
      </g>
    </EggButton>
  )
}

/* ---- Load shedding's ceiling fan -------------------------------------------- */

/* A ceiling fan in an open window, seen from below and to the side. At rest
   it is a blur (drawn still: nothing runs). When the power goes, the
   blades wind down and stop and "UPS on" is written by the window; when it
   comes back, they spin up into a blur again. Drawn over the blackout, so
   it shows in the dark window. */
export function CeilingFan() {
  const [wx, wy, ww] = MORE_SPOTS.fanWindow
  const cx = wx + ww / 2
  const cy = wy + 9
  const blade = 'M0 -1.8L21 -4Q25 0 21 4L0 1.8Z'
  return (
    <g aria-hidden="true" pointerEvents="none" className="ie-fan">
      <path d={`M${cx} ${wy + 1}V${cy - 2}`} {...LINE} strokeWidth={1.4} />
      <ellipse className="ie-fan-blur" cx={cx} cy={cy} rx={24} ry={5} {...LINE} style={PAPER} strokeWidth={1} strokeDasharray="5 3" />
      <g transform={`translate(${cx} ${cy}) scale(1 0.26)`}>
        <g className="ie-fan-blades">
          <circle r={25} fill="none" stroke="none" />
          {[0, 120, 240].map((a) => (
            <path key={a} d={blade} transform={`rotate(${a})`} {...LINE} style={PAPER} strokeWidth={1.1} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      </g>
      <circle cx={cx} cy={cy} r={2.6} {...LINE} style={PAPER} strokeWidth={1.2} />
      <Hand x={cx} y={wy - 6} size={24} rotate={-4} className="ie-note ie-ups ie-halo">
        UPS on
      </Hand>
    </g>
  )
}

/* ---- 16. Wipe the haze -------------------------------------------------------- */

const SKY_TOP = 170
const SKY_BOTTOM = 470
/** A wipe across the middle of the sky, for the keyboard. */
const KEY_WIPE = Array.from({ length: 12 }, (_, k) => [820 + k * 48, 410 - Math.sin((k / 11) * Math.PI) * 30] as const)
/** Enough dragging to count as found, in scene px. */
const FOUND_AFTER = 150
/** The mask is rebuilt on every move: stop adding once the path is this long. */
const MAX_PATH = 24000

/* Only in haze. Drag across the sky (or click, or Enter) and a patch of the
   veil is wiped clear, with soft edges; it stays until the weather changes.
   The area sits under every other egg, so they still take their clicks. On
   touch, a sideways drag wipes and an up or down one still scrolls. */
export function HazeWipe({ path, add }: { path: string; add: (part: string) => void }) {
  const { markFound } = useEggs()
  const top = SKY_TOP + below(useClearance(), 0, SCENE_W, SKY_TOP)
  const ref = useRef<SVGGElement>(null)
  const drag = useRef<{ x: number; y: number; length: number } | null>(null)

  const toScene = (e: PointerEvent<SVGGElement>) => {
    const ctm = ref.current?.ownerSVGElement?.getScreenCTM()
    if (!ctm) return null
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    return { x: Math.round(p.x), y: Math.round(p.y) }
  }
  const room = () => path.length < MAX_PATH

  const onPointerDown = (e: PointerEvent<SVGGElement>) => {
    const p = toScene(e)
    if (!p || !room()) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { ...p, length: 0 }
    add(`M${p.x} ${p.y}l0.1 0`)
  }
  const onPointerMove = (e: PointerEvent<SVGGElement>) => {
    const d = drag.current
    const p = d && toScene(e)
    if (!d || !p) return
    const step = Math.hypot(p.x - d.x, p.y - d.y)
    if (step < 10 || !room()) return
    add(`L${p.x} ${p.y}`)
    d.length += step
    d.x = p.x
    d.y = p.y
    if (d.length > FOUND_AFTER) markFound(EGG_IDS.haze, ref.current)
  }
  const onPointerEnd = () => {
    drag.current = null
  }
  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    markFound(EGG_IDS.haze, ref.current)
    const parts = KEY_WIPE.map(([x, y], k) => `${k ? 'L' : 'M'}${Math.round(x)} ${Math.round(y)}`)
    // Reduced motion: the whole patch at once.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return add(parts.join(''))
    parts.forEach((part, k) => window.setTimeout(() => add(part), k * 40))
  }

  return (
    <g
      ref={ref}
      role="button"
      tabIndex={0}
      aria-label="Wipe the haze"
      data-egg={EGG_IDS.haze}
      className="ink-egg ie-wipe"
      style={{ touchAction: 'pan-y' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onKeyDown={onKeyDown}
    >
      <rect x={20} y={top} width={SCENE_W - 40} height={Math.max(0, SKY_BOTTOM - top)} fill="transparent" />
    </g>
  )
}
