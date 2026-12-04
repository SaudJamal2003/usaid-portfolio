import { useState, type MouseEvent } from 'react'
import { eggs as eggSlots, filled } from '../../content/site'
import { handleLinkClick } from '../../router'
import { EggButton } from './EggButton'
import { COMPACT_SPOTS, EGG_IDS, EGG_SPOTS, POLE_TOP, WINDOWS, pivot, wireY, type Spot } from './config'

/* The eggs, drawn in ink over the engraving: the same blue (--ink-line)
   and about the same line weights (1.8 for outlines, 0.9 for hatching), so
   they read as part of the print. Fills are paper (--ink-paper), which
   hides the engraving behind; the one colour is marigold, on my kite.

   Every egg plays a short scene when clicked (or Enter, Space), and plays
   again on every later click. The moves are CSS keyframes keyed on
   data-playing (EggButton, index.css "ink eggs"); the class names here
   (ie-*) are the hooks. Two eggs live in EngravingScene instead, because
   they move the engraving itself: the palm and the clock. */

const LINE = { fill: 'none', stroke: 'var(--ink-line)', strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const PAPER = { fill: 'var(--ink-paper)' } as const
const INK = { fill: 'var(--ink-line)' } as const


/** A handwritten note in the scene, in the ink. */
function Hand({ x, y, size = 34, rotate = -6, className = '', anchor = 'middle', children }: { x: number; y: number; size?: number; rotate?: number; className?: string; anchor?: 'start' | 'middle' | 'end'; children: string }) {
  return (
    <text x={x} y={y} transform={`rotate(${rotate} ${x} ${y})`} textAnchor={anchor} className={`ie-hand ${className}`} style={{ ...INK, fontSize: size }}>
      {children}
    </text>
  )
}

/* ---- 2. Kite fight ------------------------------------------------------ */

function kiteGeometry({ x, y }: Spot, s: number) {
  const w = 23 * s
  const h = 30 * s
  return { w, h, mid: y - 2 * s, tail: { x, y: y + h } }
}

function KiteString({ at, s, to }: { at: Spot; s: number; to: Spot }) {
  const { tail } = kiteGeometry(at, s)
  return <path d={`M${tail.x} ${tail.y}Q${(at.x + to.x) / 2 - 60} ${(at.y + to.y) / 2 + 40} ${to.x} ${to.y}`} {...LINE} strokeWidth={1} opacity={0.75} />
}

function KiteBody({ at: { x, y }, s, fill, hatchRight = false }: { at: Spot; s: number; fill: string; hatchRight?: boolean }) {
  const { w, h, mid, tail } = kiteGeometry({ x, y }, s)
  // Hatching across one lower facet, parallel to the cross spar.
  const hatch = Array.from({ length: 6 }, (_, k) => {
    const yy = mid + ((k + 1) * (h + 2 * s)) / 7
    const reach = w * (1 - (yy - mid) / (h + 2 * s))
    return `M${x} ${yy}H${hatchRight ? x + reach : x - reach}`
  }).join('')
  return (
    <g {...LINE}>
      <path d={`M${x} ${y - h}L${x + w} ${mid}L${x} ${y + h}L${x - w} ${mid}Z`} style={{ fill }} strokeWidth={1.8} />
      <path d={`M${x} ${y - h}V${y + h}M${x - w} ${mid}Q${x} ${mid - 8 * s} ${x + w} ${mid}`} strokeWidth={1.1} />
      <path d={hatch} strokeWidth={0.9} />
      <path d={`M${tail.x} ${tail.y}c${7 * s} ${10 * s} ${-7 * s} ${18 * s} 0 ${28 * s}s${-7 * s} ${18 * s} 0 ${28 * s}`} strokeWidth={1.1} />
      {[0.45, 0.95].map((k) => (
        <path key={k} d={`M${tail.x - 5 * s} ${tail.y + 56 * s * k - 3 * s}l${10 * s} ${6 * s}M${tail.x + 5 * s} ${tail.y + 56 * s * k - 3 * s}l${-10 * s} ${6 * s}`} strokeWidth={1.1} />
      ))}
    </g>
  )
}

/* My kite (marigold) and a rival. Clicked: the rival swoops in, the
   strings cross, the rival is cut and tumbles away; "Bo kata!" */
function KiteFight({ compact }: { compact: boolean }) {
  const me = compact ? COMPACT_SPOTS.kite : EGG_SPOTS.kite
  const rival = compact ? COMPACT_SPOTS.rivalKite : EGG_SPOTS.rivalKite
  return (
    <EggButton id={EGG_IDS.kite} label="Kite fight" hit={[me.x - 30, me.y - 36, 60, 130]} ms={6000}>
      <g className="ie-rival">
        <g className="ie-rival-string">
          <KiteString at={rival} s={0.7} to={{ x: rival.x - 170, y: 520 }} />
        </g>
        <g className="ie-rival-kite" style={pivot(rival.x, rival.y)}>
          <KiteBody at={rival} s={0.7} fill="var(--ink-paper)" hatchRight />
        </g>
      </g>
      <KiteString at={me} s={1} to={{ x: 330, y: 452 }} />
      <g className="ie-mykite egg-wiggle" style={pivot(me.x, me.y + 30)}>
        <KiteBody at={me} s={1} fill="var(--kite-marigold)" />
      </g>
      <Hand x={me.x - 105} y={me.y + 6} className="ie-note ie-kite-note">
        Bo kata!
      </Hand>
    </EggButton>
  )
}

/* ---- 3. Chai -------------------------------------------------------------- */

/* A kettle comes in, tips and pours; the glass fills and steams. */
function Chai() {
  const { x, y } = EGG_SPOTS.chai
  // The kettle's own drawing, centred on its body; the spout points left.
  const kx = x + 24
  const ky = y - 40
  return (
    <EggButton id={EGG_IDS.chai} label="Pour chai" hit={[x - 22, y - 100, 82, 102]} ms={5200}>
      <g transform={`translate(${x} ${y}) scale(1.6) translate(${-x} ${-y})`}>
      <defs>
        <clipPath id="ie-chai-glass">
          <path d={`M${x - 6.2} ${y - 16}L${x + 6.2} ${y - 16}L${x + 4.8} ${y - 0.8}L${x - 4.8} ${y - 0.8}Z`} />
        </clipPath>
      </defs>
      <g className="ie-kettle" style={pivot(kx, ky)}>
        <g {...LINE}>
          <path d={`M${kx - 12} ${ky + 9}Q${kx - 14} ${ky - 6} ${kx} ${ky - 8}Q${kx + 14} ${ky - 6} ${kx + 12} ${ky + 9}Z`} style={PAPER} strokeWidth={1.6} />
          <path d={`M${kx - 11} ${ky + 2}L${kx - 21} ${ky - 6}L${kx - 23} ${ky - 9}`} strokeWidth={1.6} />
          <path d={`M${kx + 10} ${ky - 4}q9 2 6 11`} strokeWidth={1.4} />
          <path d={`M${kx - 4} ${ky - 9}h8M${kx} ${ky - 9}v-3`} strokeWidth={1.4} />
          <path d={[-6, -2, 2, 6].map((dx) => `M${kx + dx} ${ky - 3}V${ky + 7}`).join('')} strokeWidth={0.8} />
        </g>
      </g>
      <path className="ie-stream" d={`M${x + 8} ${y - 32}Q${x + 2} ${y - 26} ${x + 1} ${y - 13}`} {...LINE} strokeWidth={1.6} pathLength={1} />
      <g className="egg-wiggle" style={pivot(x, y)}>
        <path d={`M${x - 7} ${y - 17}L${x + 7} ${y - 17}L${x + 5.5} ${y}L${x - 5.5} ${y}Z`} {...LINE} style={PAPER} strokeWidth={1.5} />
        <g clipPath="url(#ie-chai-glass)">
          <g className="ie-chai-level" style={pivot(x, y)}>
            <path d={`M${x - 7} ${y - 11}H${x + 7}`} {...LINE} strokeWidth={1} />
            <path d={[-4, -2, 0, 2, 4].map((dx) => `M${x + dx} ${y - 9.5}V${y - 1.5}`).join('')} {...LINE} strokeWidth={0.8} />
          </g>
        </g>
      </g>
      {[-4, 0, 4].map((dx, i) => (
        <path key={dx} className="ie-steam" style={{ animationDelay: `${2600 + i * 260}ms` }} d={`M${x + dx} ${y - 21}c-4 -6 4 -10 0 -16s-4 -10 0 -${14 - i * 2}`} {...LINE} strokeWidth={1.1} />
      ))}
      </g>
    </EggButton>
  )
}

/* ---- 4. Crows ------------------------------------------------------------- */

const CROW = 'M-20 -1L-11 -6C-9 -14 -1 -17 6 -15C8 -20 15 -21 18 -17L25 -15.5L18 -13C17 -9 13 -6 8 -5C3 -2 -5 -2 -10 -4Z'

function Crow({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1.45 : 1.45} 1.45)`}>
      <path d={CROW} style={INK} />
      <path d="M-1 -4L0 0M3 -4L4 0" {...LINE} strokeWidth={0.9} />
      {/* The wing, folded; it beats in flight. */}
      <path className="ie-wing" d="M-8 -7Q-2 -13 7 -11Q0 -8 -8 -7Z" style={INK} />
      <path d="M-6 -8Q0 -12 6 -10M-8 -6Q-1 -9 5 -7" fill="none" style={{ stroke: 'var(--ink-paper)' }} strokeWidth={0.5} opacity={0.6} />
      <circle cx={14} cy={-16} r={0.8} style={PAPER} />
    </g>
  )
}

/* Three crows on the wires take off and fly out of the frame, then are back
   on the wire a moment later. */
function Crows({ compact }: { compact: boolean }) {
  const x = compact ? COMPACT_SPOTS.crowsX : EGG_SPOTS.crows.x
  const birds = [
    { x, y: wireY('upper', x) },
    { x: x + 58, y: wireY('lower', x + 58), flip: true },
    { x: x + 122, y: wireY('upper', x + 122) },
  ]
  const xs = birds.map((b) => b.x)
  const ys = birds.map((b) => b.y)
  return (
    <EggButton
      id={EGG_IDS.crows}
      label="Scatter the crows"
      hit={[Math.min(...xs) - 24, Math.min(...ys) - 28, Math.max(...xs) - Math.min(...xs) + 52, Math.max(...ys) - Math.min(...ys) + 34]}
      ms={5000}
    >
      <g className="egg-wiggle" style={pivot(x + 60, ys[0])}>
        {birds.map((b, i) => (
          <g key={i} className="ie-crow" style={{ animationDelay: `${i * 140}ms`, ['--fly-x' as string]: `${-260 - i * 90}px` }}>
            <Crow {...b} />
          </g>
        ))}
      </g>
    </EggButton>
  )
}

/* ---- 5. Load shedding ------------------------------------------------------ */

function Pole({ x, y, top }: { x: number; y: number; top: number }) {
  const arms = [top + 38, top + 101]
  // Shade on the pole's left side: two long strokes, like the engraving's.
  const hatch = `M${x - 3} ${top + 4}V${y}M${x - 1.2} ${top + 8}V${y}`
  const fins = Array.from({ length: 6 }, (_, k) => `M${x + 15 + k * 6} ${top + 154}V${top + 210}`).join('')
  return (
    <g {...LINE}>
      <rect x={x - 5} y={top} width={10} height={y - top} style={PAPER} stroke="none" />
      <path d={`M${x - 5} ${top}V${y}M${x + 5} ${top}V${y}M${x - 5} ${top}Q${x} ${top - 6} ${x + 5} ${top}`} strokeWidth={1.8} />
      <path d={hatch} strokeWidth={0.7} />
      {arms.map((ay) => (
        <g key={ay}>
          <rect x={x - 34} y={ay - 3} width={68} height={6} rx={1} style={PAPER} strokeWidth={1.4} />
          {[-28, 28].map((dx) => (
            <path key={dx} d={`M${x + dx - 3} ${ay - 3}L${x + dx - 2} ${ay - 9}H${x + dx + 2}L${x + dx + 3} ${ay - 3}`} style={PAPER} strokeWidth={1.1} />
          ))}
        </g>
      ))}
      <path d={`M${x + 22} ${top + 132}Q${x + 26} ${top + 82} ${x + 28} ${arms[1] - 9}M${x + 40} ${top + 132}Q${x + 36} ${top + 72} ${x + 28} ${arms[0] - 9}`} strokeWidth={1} />
      <path d={`M${x + 5} ${top + 156}h5v6h-5M${x + 5} ${top + 200}h5v6h-5`} strokeWidth={1.3} />
      <g className="egg-wiggle" style={pivot(x + 30, top + 220)}>
        <rect x={x + 9} y={top + 144} width={42} height={76} rx={4} style={PAPER} strokeWidth={1.6} />
        <path d={`M${x + 8} ${top + 146}Q${x + 30} ${top + 135} ${x + 52} ${top + 146}`} strokeWidth={1.4} />
        <path d={`M${x + 22} ${top + 140}V${top + 132}M${x + 40} ${top + 140}V${top + 132}`} strokeWidth={1.6} />
        <path d={fins} strokeWidth={0.9} />
        <path d={Array.from({ length: 18 }, (_, k) => `M${x + 44} ${top + 152 + k * 3.6}h5`).join('')} strokeWidth={0.7} />
      </g>
    </g>
  )
}

/** A spark: short rays out from a point, in ink. */
function sparkRays(x: number, y: number, r0: number, r1: number, n = 8, turn = 0) {
  return Array.from({ length: n }, (_, k) => {
    const a = turn + (k * 2 * Math.PI) / n
    const r = k % 2 ? r1 * 0.65 : r1
    return `M${x + Math.cos(a) * r0} ${y + Math.sin(a) * r0}L${x + Math.cos(a) * r} ${y + Math.sin(a) * r}`
  }).join('')
}

/* The transformer sparks and the street goes dark; a few seconds later the
   power is back. The blackout itself is drawn by Blackout (below), keyed on
   this egg's data-playing. */
function LoadShedding({ compact }: { compact: boolean }) {
  const { x, y } = EGG_SPOTS.pole
  const top = compact ? POLE_TOP.compact : POLE_TOP.wide
  const a = { x: x + 22, y: top + 130 }
  const b = { x: x + 40, y: top + 130 }
  return (
    <EggButton id={EGG_IDS.pole} label="Load shedding" hit={[x - 36, top - 8, 92, y - top + 8]} ms={4200}>
      <Pole x={x} y={y} top={top} />
      <g className="ie-spark" {...LINE} strokeWidth={1.4}>
        <path d={sparkRays(a.x, a.y, 4, 15)} />
        <path d={sparkRays(b.x, b.y, 4, 12, 8, 0.4)} />
        <path d={`M${a.x} ${a.y - 3}l5 -6l3 5l5 -7l4 6`} strokeWidth={1.2} />
      </g>
      <g className="ie-spark ie-spark-late" {...LINE} strokeWidth={1.2}>
        <path d={sparkRays(b.x + 2, b.y - 4, 3, 16, 10, 0.2)} />
      </g>
    </EggButton>
  )
}

/** The windows go dark, and the whole street dims, while the power is out. */
export function Blackout() {
  return (
    <g aria-hidden="true" className="ie-blackout" pointerEvents="none">
      <rect x={0} y={0} width={2172} height={724} className="ie-blackout-veil" />
      {WINDOWS.map(([x, y, w, h]) => (
        <rect key={x} x={x} y={y} width={w} height={h} className="ie-blackout-window" />
      ))}
    </g>
  )
}

/* ---- 6. Cricket ------------------------------------------------------------ */

/* The kid swings, the ball flies over the city and out of the frame, and a
   link to the CricPR case study is pencilled in beside the roof. */
function Cricket() {
  const { x, y } = EGG_SPOTS.cricket
  const [linked, setLinked] = useState(false)
  const shorts = Array.from({ length: 3 }, (_, k) => `M${x - 5} ${y - 20 + k * 2}H${x + 5}`).join('')
  const hands = { x: x + 14, y: y - 44 }
  return (
    <>
      <EggButton id={EGG_IDS.cricket} label="Rooftop cricket" hit={[x - 12, y - 74, 46, 76]} ms={3000} onPlay={() => setLinked(true)}>
        <g {...LINE} className="egg-wiggle" style={pivot(x, y)}>
          <path d={`M${x - 4} ${y}L${x - 3} ${y - 16}M${x + 4} ${y}L${x + 2} ${y - 16}M${x - 7} ${y}h4M${x + 3} ${y}h4`} strokeWidth={1.8} />
          <path d={`M${x - 6} ${y - 16}L${x + 5} ${y - 16}L${x + 6} ${y - 22}L${x - 6} ${y - 22}Z`} style={PAPER} strokeWidth={1.3} />
          <path d={shorts} strokeWidth={0.8} />
          <path d={`M${x - 7} ${y - 22}L${x + 6} ${y - 22}L${x + 5} ${y - 36}Q${x} ${y - 38} ${x - 6} ${y - 36}Z`} style={PAPER} strokeWidth={1.4} />
          <path d={[-4, -1.5, 1, 3.5].map((dx) => `M${x + dx} ${y - 35}V${y - 23}`).join('')} strokeWidth={0.7} />
          <path d={`M${x - 6} ${y - 34}L${x + 4} ${y - 29}L${x + 10} ${y - 33}`} strokeWidth={1.6} />
          <circle cx={x - 1} cy={y - 43} r={5.5} style={PAPER} strokeWidth={1.4} />
          <path d={`M${x - 6.5} ${y - 44}Q${x - 1} ${y - 52} ${x + 4.5} ${y - 44}Q${x - 1} ${y - 47} ${x - 6.5} ${y - 44}Z`} style={INK} strokeWidth={1} />
          <g className="ie-bat" style={pivot(hands.x, hands.y)}>
            <path d={`M${x + 9} ${y - 33}L${x + 15} ${y - 45}`} strokeWidth={1.8} />
            <path d={`M${x + 14} ${y - 44}L${x + 18} ${y - 47}L${x + 30} ${y - 68}Q${x + 28} ${y - 72} ${x + 25} ${y - 70}Z`} style={PAPER} strokeWidth={1.3} />
          </g>
        </g>
        <g className="ie-ball-x">
          <g className="ie-ball-y">
            <circle cx={x - 6} cy={y - 40} r={5} {...LINE} style={PAPER} strokeWidth={1.4} />
            <path d={`M${x - 9.5} ${y - 42.5}q3.5 2.5 7 5`} {...LINE} strokeWidth={0.8} />
          </g>
        </g>
      </EggButton>
      {linked && (
        <a
          href="/work/cric-pr"
          onClick={(e) => handleLinkClick(e as unknown as MouseEvent<HTMLElement>, '/work/cric-pr')}
          className="ie-link"
          aria-label="CricPR case study"
        >
          <rect x={x + 24} y={y - 156} width={112} height={50} fill="transparent" />
          <Hand x={x + 80} y={y - 120} size={36} rotate={-5}>
            CricPR
          </Hand>
          <path d={`M${x + 38} ${y - 112}q42 -6 84 -4`} {...LINE} strokeWidth={1.4} transform={`rotate(-5 ${x + 80} ${y - 120})`} />
        </a>
      )}
    </>
  )
}

/* ---- 7. Dish and TV --------------------------------------------------------- */

/* Placeholder stills for the TV, in ink, until Usaid's own motion work is
   there (eggs.tvStills in content/site.ts): a ball's bounce, a wave, a
   turning square. */
function TvStills({ sx, sy, sw, sh }: { sx: number; sy: number; sw: number; sh: number }) {
  const cx = sx + sw / 2
  const cy = sy + sh / 2
  const bounce = [0, 1, 2, 3, 4].map((k) => `M${sx + 5 + k * 6.5} ${sy + sh - 5 - [2, 12, 16, 12, 2][k]}a1.6 1.6 0 1 0 0.1 0`).join('')
  return (
    <g {...LINE} strokeWidth={1}>
      <g className="ie-still" style={{ animationDelay: '-2200ms' }}>
        <path d={bounce} strokeWidth={1.2} />
        <path d={`M${sx + 3} ${sy + sh - 4}H${sx + sw - 3}`} strokeWidth={0.8} />
      </g>
      <g className="ie-still" style={{ animationDelay: '-1100ms' }}>
        <path d={`M${sx + 3} ${cy}q4.5 -8 9 0t9 0t9 0t9 0`} strokeWidth={1.2} />
      </g>
      <g className="ie-still" style={{ animationDelay: '0ms' }}>
        <rect x={cx - 6} y={cy - 6} width={12} height={12} transform={`rotate(20 ${cx} ${cy})`} strokeWidth={1.2} />
        <rect x={cx - 6} y={cy - 6} width={12} height={12} transform={`rotate(-10 ${cx} ${cy})`} strokeWidth={0.6} opacity={0.6} />
      </g>
    </g>
  )
}

/* Static noise for the screen: short ink flecks, seeded so it is the same
   every visit. */
const NOISE = (() => {
  let seed = 11
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  return Array.from({ length: 70 }, () => `M${(rand() * 60).toFixed(1)} ${(rand() * 48).toFixed(1)}h${(0.8 + rand() * 2.4).toFixed(1)}`).join('')
})()

/* The dish swings round hunting for a signal; the TV on the roof fizzes
   with static, then tunes in to a run of stills. */
function DishAndTv() {
  const d = EGG_SPOTS.dish
  const t = EGG_SPOTS.tv
  const cx = d.x + 2
  const cy = d.y - 22
  // The TV: a little set on legs, its screen inset with rounded corners.
  const w = 46
  const h = 34
  const tx = t.x - w / 2
  const ty = t.y - h - 6
  const screen = { sx: tx + 4, sy: ty + 4, sw: 30, sh: h - 8 }
  return (
    <EggButton id={EGG_IDS.dish} label="Dish and TV" hit={[d.x - 18, d.y - 40, 40, 42]} ms={6000}>
      <g {...LINE}>
        <path d={`M${d.x} ${d.y}V${d.y - 15}M${d.x - 6} ${d.y}H${d.x + 6}`} strokeWidth={1.6} />
        <g className="ie-dish egg-wiggle" style={pivot(d.x, d.y - 15)}>
          <g transform={`rotate(-35 ${cx} ${cy})`}>
            <ellipse cx={cx} cy={cy} rx={15} ry={6.5} style={PAPER} strokeWidth={1.5} />
            <path d={`M${cx - 10} ${cy + 1}Q${cx} ${cy + 5} ${cx + 10} ${cy + 1}M${cx - 6} ${cy + 3}Q${cx} ${cy + 5.5} ${cx + 6} ${cy + 3}`} strokeWidth={0.8} />
          </g>
          <path d={`M${cx} ${cy}L${cx + 13} ${cy - 11}`} strokeWidth={1.2} />
          <circle cx={cx + 14} cy={cy - 12} r={1.8} style={INK} stroke="none" />
        </g>
        {/* Signal, dish to set. */}
        <path className="ie-signal" d={`M${cx + 22} ${cy - 18}q5 4 0 9M${cx + 28} ${cy - 22}q8 7 0 16`} strokeWidth={1.1} />
      </g>
      <g {...LINE}>
        <path d={`M${tx + 8} ${ty + h}l-3 6M${tx + w - 8} ${ty + h}l3 6M${t.x - 6} ${ty}l-6 -10M${t.x + 2} ${ty}l7 -12`} strokeWidth={1.2} />
        <rect x={tx} y={ty} width={w} height={h} rx={4} style={PAPER} strokeWidth={1.7} />
        <rect x={screen.sx} y={screen.sy} width={screen.sw} height={screen.sh} rx={5} strokeWidth={1.2} />
        <circle cx={tx + w - 6} cy={ty + 10} r={2.2} strokeWidth={1} />
        <circle cx={tx + w - 6} cy={ty + 19} r={2.2} strokeWidth={1} />
        <path d={`M${tx + w - 9} ${ty + 26}h6M${tx + w - 9} ${ty + 29}h6`} strokeWidth={0.7} />
        <defs>
          <clipPath id="ie-tv-screen">
            <rect x={screen.sx + 0.6} y={screen.sy + 0.6} width={screen.sw - 1.2} height={screen.sh - 1.2} rx={4.4} />
          </clipPath>
        </defs>
        <g clipPath="url(#ie-tv-screen)">
          <path d={`M${screen.sx} ${screen.sy + 6}H${screen.sx + screen.sw}M${screen.sx} ${screen.sy + 13}H${screen.sx + screen.sw}M${screen.sx} ${screen.sy + 20}H${screen.sx + screen.sw}`} strokeWidth={0.5} opacity={0.45} className="ie-tv-off" />
          <g className="ie-static">
            <g className="ie-noise">
              <path d={NOISE} transform={`translate(${screen.sx - 15} ${screen.sy - 12})`} strokeWidth={1.1} />
            </g>
          </g>
          <g className="ie-stills">
            <TvStills {...screen} />
          </g>
        </g>
      </g>
    </EggButton>
  )
}

/* ---- 8. Rickshaw ------------------------------------------------------------ */

/* It drives off along the ground line, wheels turning, and comes back round
   from the other side. "Hire Usaid" is painted on its canopy. */
function Rickshaw() {
  const { x, y } = EGG_SPOTS.rickshaw
  const k = 1.3
  const canopy = Array.from({ length: 9 }, (_, i) => `M${x - 54 + (i < 2 ? 4 - i * 2 : 0)} ${y - 70 + i * 2.6}H${x + 34 - (i < 2 ? 6 - i * 3 : 0)}`).join('')
  const body = Array.from({ length: 12 }, (_, i) => `M${x - 52 + i * 9} ${y - 14}L${x - 46 + i * 9} ${y - 24}`).join('')
  const wheel = (cx: number, r: number) => (
    <g key={cx}>
      <circle cx={cx} cy={y - r} r={r} style={PAPER} strokeWidth={1.8} />
      <circle cx={cx} cy={y - r} r={r - 3} strokeWidth={0.8} />
      <g className="ie-spokes" style={pivot(cx, y - r)}>
        <path d={[0, 1, 2, 3, 4, 5].map((i) => `M${cx} ${y - r}L${cx + Math.cos((i * Math.PI) / 3) * (r - 3)} ${y - r + Math.sin((i * Math.PI) / 3) * (r - 3)}`).join('')} strokeWidth={0.8} />
      </g>
      <circle cx={cx} cy={y - r} r={2.4} style={INK} stroke="none" />
    </g>
  )
  return (
    <EggButton id={EGG_IDS.rickshaw} label="Rickshaw: Hire Usaid" hit={[x - 82, y - 100, 172, 104]} ms={7000}>
      <g className="ie-drive">
        <g transform={`translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})`}>
          <g className="ie-bob egg-wiggle" style={pivot(x, y)}>
            <g {...LINE}>
              <path
                d={`M${x - 58} ${y - 48}L${x - 58} ${y - 18}Q${x - 58} ${y - 12} ${x - 52} ${y - 12}L${x + 56} ${y - 12}Q${x + 62} ${y - 13} ${x + 60} ${y - 20}L${x + 50} ${y - 40}Q${x + 44} ${y - 52} ${x + 36} ${y - 56}L${x + 36} ${y - 48}Z`}
                style={PAPER}
                strokeWidth={1.8}
              />
              <path d={`M${x - 58} ${y - 48}C${x - 58} ${y - 66} ${x - 50} ${y - 74} ${x - 30} ${y - 74}L${x + 18} ${y - 74}C${x + 32} ${y - 74} ${x + 38} ${y - 66} ${x + 38} ${y - 56}Z`} style={PAPER} strokeWidth={1.8} />
              <path d={canopy} strokeWidth={0.9} />
              {/* The painted panel on the canopy. */}
              <rect x={x - 46} y={y - 71} width={74} height={19} rx={2} style={PAPER} strokeWidth={1} />
              <path d={`M${x - 52} ${y - 46}L${x - 52} ${y - 26}L${x - 4} ${y - 26}L${x - 4} ${y - 46}`} style={PAPER} strokeWidth={1.3} />
              <path d={`M${x - 46} ${y - 32}Q${x - 28} ${y - 36} ${x - 10} ${y - 32}M${x + 2} ${y - 46}L${x + 2} ${y - 22}`} strokeWidth={1.1} />
              <path d={`M${x + 36} ${y - 56}L${x + 48} ${y - 38}M${x + 24} ${y - 40}l8 -4h6`} strokeWidth={1.2} />
              <path d={body} strokeWidth={0.8} />
            </g>
            <text x={x - 9} y={y - 56.5} textAnchor="middle" className="ie-hand" style={{ ...INK, fontSize: 16 }}>
              Hire Usaid
            </text>
          </g>
          <g {...LINE}>
            {wheel(x - 32, 11)}
            {wheel(x + 46, 9)}
          </g>
        </g>
      </g>
      <path d={`M${x - 66 * k} ${y + 1}H${x + 70 * k}M${x - 52 * k} ${y + 4}H${x + 56 * k}`} {...LINE} strokeWidth={0.8} opacity={0.7} className="ie-rickshaw-shadow" />
    </EggButton>
  )
}

/* ---- 9. The note on the water tank ------------------------------------------ */

/* Two versions of a few handwritten lines; each click rubs the old one out
   and writes the other. */
const SCRIBBLES = [
  ['q2 -3 4 0t4 0t4 0t4 0', 'q2 -3 4 0t4 0t3 0', 'q2 -3 4 0t4 0t4 0t2 0'],
  ['q1.6 -3.4 3 0t3 0t3 0t3 0t3 0', 'q2 -3 4 0t4 0', 'q1.6 -3.4 3 0t3 0t3 0t3 0'],
]

function Note() {
  const { x, y } = EGG_SPOTS.note
  const [version, setVersion] = useState(0)
  const lines = (v: number, className: string) => (
    <g className={className} {...LINE} strokeWidth={1}>
      {SCRIBBLES[v].map((d, i) => (
        <path key={i} d={`M${x - 10} ${y - 6 + i * 6.5}${d}`} pathLength={1} style={{ ['--i' as string]: i }} />
      ))}
    </g>
  )
  return (
    <EggButton id={EGG_IDS.note} label="Rewrite my note" hit={[x - 20, y - 24, 40, 48]} ms={3000} onEnd={() => setVersion((v) => 1 - v)}>
      <g transform={`rotate(-6 ${x} ${y})`}>
        <g className="egg-wiggle" style={pivot(x, y - 16)}>
          <rect x={x - 15} y={y - 17} width={30} height={35} rx={1} {...LINE} style={{ fill: 'var(--surface)' }} strokeWidth={1.2} />
          {lines(version, 'ie-note-old')}
          {lines(1 - version, 'ie-note-new')}
          <circle cx={x} cy={y - 14} r={2.4} style={INK} stroke="none" />
        </g>
      </g>
    </EggButton>
  )
}

/* ---- 12. The water tank ------------------------------------------------------ */

const TANK_NOTE = filled(eggSlots.tankNote) ?? 'Karachi, 6am'

/* The right roof's tank overflows: water wells over the rim, runs down both
   sides and spreads into a puddle; a note goes up beside it. */
function Tank() {
  const { x, y } = EGG_SPOTS.tank
  const base = 520
  const left = x - 30
  const right = x + 30
  // Water is paper with ink edges, so it reads over the tank's hatching.
  const sheet = (side: -1 | 1) => {
    const e = side < 0 ? left : right
    return `M${e - 6 * side} ${y + 5}C${e + 10 * side} ${y + 18} ${e + 4 * side} ${y + 32} ${e + 8 * side} ${base}L${e + 1 * side} ${base}C${e - 2 * side} ${y + 30} ${e + 2 * side} ${y + 18} ${e - 12 * side} ${y + 7}Z`
  }
  return (
    <EggButton id={EGG_IDS.tank} label="Water tank" hit={[left - 8, y - 10, 76, base - y + 16]} ms={6000}>
      <g {...LINE}>
        <g className="ie-run" style={pivot(x, y)}>
          {([-1, 1] as const).map((side) => (
            <g key={side}>
              <path d={sheet(side)} style={PAPER} strokeWidth={1.3} />
              <path d={`M${(side < 0 ? left : right) + 3 * side} ${y + 14}q${3 * side} 12 ${2 * side} 26`} strokeWidth={0.8} />
            </g>
          ))}
        </g>
        <path className="ie-brim egg-wiggle" style={{ ...PAPER, ...pivot(x, y) }} d={`M${left - 4} ${y + 7}q4 -11 11 -7t13 -3t12 0t12 -2t14 3L${right + 4} ${y + 9}Q${x} ${y + 3} ${left - 4} ${y + 7}Z`} strokeWidth={1.4} />
        {[left - 10, right + 10].map((dx, i) => (
          <path key={dx} className="ie-drip" style={{ animationDelay: `${1300 + i * 380}ms`, ...PAPER }} d={`M${dx} ${y + 22}q-2.4 4.4 0 6.4q2.4 -2 0 -6.4Z`} strokeWidth={1} />
        ))}
        <g className="ie-puddle" style={pivot(x, base + 3)}>
          <ellipse cx={x} cy={base + 3} rx={60} ry={6} style={PAPER} strokeWidth={1.3} />
          <path d={`M${x - 42} ${base + 2}q6 -2 12 0M${x - 8} ${base + 4}q8 -2 16 0M${x + 30} ${base + 2}q6 -2 12 0`} strokeWidth={0.9} />
        </g>
      </g>
      <Hand x={x + 2} y={y - 44} size={30} rotate={-4} className="ie-note ie-tank-note">
        {TANK_NOTE}
      </Hand>
    </EggButton>
  )
}

/* ---- 15. Hick's law, in the stars (night) --------------------------------------- */

const HICKS_LINE = filled(eggSlots.hicksLawLine)

/* Seven stars on the curve of Hick's law, T = b log2(n + 1): the more
   choices, the longer the decision, but each new one costs a little less.
   Clicked, the stars join up and the name is written under them. */
function Constellation() {
  const { x, y } = EGG_SPOTS.stars
  const stars = Array.from({ length: 7 }, (_, n) => [x + n * 27, y - 30 * Math.log2(n + 1)] as const)
  const sparkle = (sx: number, sy: number, r: number) =>
    `M${sx} ${sy - r}L${sx + r * 0.25} ${sy - r * 0.25}L${sx + r} ${sy}L${sx + r * 0.25} ${sy + r * 0.25}L${sx} ${sy + r}L${sx - r * 0.25} ${sy + r * 0.25}L${sx - r} ${sy}L${sx - r * 0.25} ${sy - r * 0.25}Z`
  return (
    <EggButton id={EGG_IDS.stars} label="Join the stars" hit={[x - 14, y - 100, 196, 150]} ms={4500}>
      <g {...LINE} strokeWidth={1}>
        {stars.slice(1).map(([sx, sy], i) => (
          <path key={i} className="ie-link-line" d={`M${stars[i][0]} ${stars[i][1]}L${sx} ${sy}`} pathLength={1} style={{ animationDelay: `${i * 260}ms` }} />
        ))}
      </g>
      <g className="egg-wiggle" style={pivot(x + 80, y - 40)}>
        {stars.map(([sx, sy], i) => (
          <path key={i} d={sparkle(sx, sy, i % 3 === 0 ? 7 : 5)} style={INK} />
        ))}
      </g>
      <Hand x={x + 84} y={y + 34} size={32} rotate={-3} className="ie-note ie-hicks">
        Hick&apos;s law
      </Hand>
      {HICKS_LINE && (
        <Hand x={x + 84} y={y + 62} size={22} rotate={-3} className="ie-note ie-hicks">
          {HICKS_LINE}
        </Hand>
      )}
    </EggButton>
  )
}

/* ---- All of them ----------------------------------------------------------------- */

export function InkEggs({ compact, night }: { compact: boolean; night: boolean }) {
  return (
    <g className="ink-eggs">
      <LoadShedding compact={compact} />
      <KiteFight compact={compact} />
      <Crows compact={compact} />
      <DishAndTv />
      <Chai />
      <Note />
      <Tank />
      <Cricket />
      <Rickshaw />
      {night && <Constellation />}
    </g>
  )
}
