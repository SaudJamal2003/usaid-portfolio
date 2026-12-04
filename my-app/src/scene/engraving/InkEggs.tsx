import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { useEggs } from '../../eggs/context'
import type { EggId } from '../../eggs/registry'
import { EGG_IDS, EGG_SPOTS, at, wireY, type Spot } from './config'

/* The eggs, drawn in ink over the engraving: the same blue (--ink-line)
   and about the same line weights (1.8 for outlines, 0.9 for hatching), so
   they read as part of the print. Each object's paper fill (--ink-paper)
   hides the engraving behind it; in Colour mode that fill takes a wash
   instead (--wash-*, index.css). Static for this round: clicking counts the
   egg; the behaviour (wiggles, steam, sweeping hands) comes later. */

const LINE = { fill: 'none', stroke: 'var(--ink-line)', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

type EggProps = {
  id: EggId | null
  label: string
  hit: [number, number, number, number]
  children: ReactNode
}

/** One drawn egg: a real button for the keyboard, a generous hit box. */
function Egg({ id, label, hit, children }: EggProps) {
  const { markFound } = useEggs()
  const ref = useRef<SVGGElement>(null)
  const [hx, hy, hw, hh] = hit
  if (!id) return <g aria-hidden="true">{children}</g>
  const find = () => markFound(id, ref.current)
  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      find()
    }
  }
  return (
    <g ref={ref} role="button" tabIndex={0} aria-label={label} data-egg={id} className="ink-egg" onClick={find} onKeyDown={onKeyDown}>
      <rect x={hx} y={hy} width={hw} height={hh} fill="transparent" />
      {children}
    </g>
  )
}

/* ---- Kites ------------------------------------------------------------ */

function Kite({ at: { x, y }, s, to, wash, hatchRight = false }: { at: Spot; s: number; to: Spot; wash: string; hatchRight?: boolean }) {
  const w = 23 * s
  const h = 30 * s
  const mid = y - 2 * s
  // Hatching across one lower facet, parallel to the cross spar.
  const hatch = Array.from({ length: 6 }, (_, k) => {
    const yy = mid + ((k + 1) * (h + 2 * s)) / 7
    const reach = w * (1 - (yy - mid) / (h + 2 * s))
    return `M${x} ${yy}H${hatchRight ? x + reach : x - reach}`
  }).join('')
  const tailX = x
  const tailY = y + h
  return (
    <g {...LINE}>
      <path d={`M${tailX} ${tailY}Q${(x + to.x) / 2 - 60} ${(y + to.y) / 2 + 40} ${to.x} ${to.y}`} strokeWidth={1} opacity={0.75} />
      <path d={`M${x} ${y - h}L${x + w} ${mid}L${x} ${y + h}L${x - w} ${mid}Z`} style={{ fill: wash }} strokeWidth={1.8} />
      <path d={`M${x} ${y - h}V${y + h}M${x - w} ${mid}Q${x} ${mid - 8 * s} ${x + w} ${mid}`} strokeWidth={1.1} />
      <path d={hatch} strokeWidth={0.9} />
      <path d={`M${tailX} ${tailY}c${7 * s} ${10 * s} ${-7 * s} ${18 * s} 0 ${28 * s}s${-7 * s} ${18 * s} 0 ${28 * s}`} strokeWidth={1.1} />
      {[0.45, 0.95].map((k) => (
        <path key={k} d={`M${tailX - 5 * s} ${tailY + 56 * s * k - 3 * s}l${10 * s} ${6 * s}M${tailX + 5 * s} ${tailY + 56 * s * k - 3 * s}l${-10 * s} ${6 * s}`} strokeWidth={1.1} />
      ))}
    </g>
  )
}

/* ---- Chai ------------------------------------------------------------- */

function Chai({ at: { x, y } }: { at: Spot }) {
  return (
    <g {...LINE}>
      {[-4, 0, 4].map((dx, i) => (
        <path key={dx} d={`M${x + dx} ${y - 21}c-4 -6 4 -10 0 -16s-4 -10 0 -${14 - i * 2}`} strokeWidth={1.1} opacity={0.8} />
      ))}
      <path d={`M${x - 7} ${y - 17}L${x + 7} ${y - 17}L${x + 5.5} ${y}L${x - 5.5} ${y}Z`} style={{ fill: 'var(--wash-chai)' }} strokeWidth={1.5} />
      <path d={`M${x - 6.4} ${y - 11}H${x + 6.4}`} strokeWidth={1} />
      <path d={[-4, -2, 0, 2, 4].map((dx) => `M${x + dx} ${y - 9.5}V${y - 1.5}`).join('')} strokeWidth={0.8} />
    </g>
  )
}

/* ---- Crows ------------------------------------------------------------ */

const CROW =
  'M-20 -1L-11 -6C-9 -14 -1 -17 6 -15C8 -20 15 -21 18 -17L25 -15.5L18 -13C17 -9 13 -6 8 -5C3 -2 -5 -2 -10 -4Z'

function Crow({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1.45 : 1.45} 1.45)`}>
      <path d={CROW} style={{ fill: 'var(--ink-line)' }} />
      <path d="M-1 -4L0 0M3 -4L4 0" {...LINE} strokeWidth={0.9} />
      <path d="M-6 -8Q0 -12 6 -10M-8 -6Q-1 -9 5 -7" fill="none" style={{ stroke: 'var(--ink-paper)' }} strokeWidth={0.5} opacity={0.6} />
      <circle cx={14} cy={-16} r={0.8} style={{ fill: 'var(--ink-paper)' }} />
    </g>
  )
}

function Crows({ compact }: { compact: boolean }) {
  const spot = at(EGG_SPOTS.crows, compact)
  const birds = compact
    ? [
        { x: spot.x, y: spot.y },
        { x: spot.x + 34, y: spot.y, flip: true },
        { x: spot.x + 70, y: spot.y },
      ]
    : [
        { x: spot.x, y: wireY('upper', spot.x) },
        { x: spot.x + 58, y: wireY('lower', spot.x + 58), flip: true },
        { x: spot.x + 122, y: wireY('upper', spot.x + 122) },
      ]
  const xs = birds.map((b) => b.x)
  const ys = birds.map((b) => b.y)
  return (
    <Egg id={EGG_IDS.crows} label="Crows on the wire" hit={[Math.min(...xs) - 24, Math.min(...ys) - 28, Math.max(...xs) - Math.min(...xs) + 52, Math.max(...ys) - Math.min(...ys) + 34]}>
      {birds.map((b, i) => (
        <Crow key={i} {...b} />
      ))}
    </Egg>
  )
}

/* ---- Pole and transformer (load shedding) ------------------------------ */

function Pole({ at: { x, y }, top = 28 }: { at: Spot; top?: number }) {
  // On wide screens the top sits where the engraving's wires end; phones
  // get a shorter pole, clear of the header.
  const arms = [top + 38, top + 101]
  // Shade on the pole's left side: two long strokes, like the engraving's.
  const hatch = `M${x - 3} ${top + 4}V${y}M${x - 1.2} ${top + 8}V${y}`
  const fins = Array.from({ length: 6 }, (_, k) => `M${x + 15 + k * 6} ${top + 154}V${top + 210}`).join('')
  return (
    <g {...LINE}>
      <rect x={x - 5} y={top} width={10} height={y - top} style={{ fill: 'var(--ink-paper)' }} stroke="none" />
      <path d={`M${x - 5} ${top}V${y}M${x + 5} ${top}V${y}M${x - 5} ${top}Q${x} ${top - 6} ${x + 5} ${top}`} strokeWidth={1.8} />
      <path d={hatch} strokeWidth={0.7} />
      {arms.map((ay) => (
        <g key={ay}>
          <rect x={x - 34} y={ay - 3} width={68} height={6} rx={1} style={{ fill: 'var(--ink-paper)' }} strokeWidth={1.4} />
          {[-28, 28].map((dx) => (
            <path key={dx} d={`M${x + dx - 3} ${ay - 3}L${x + dx - 2} ${ay - 9}H${x + dx + 2}L${x + dx + 3} ${ay - 3}`} style={{ fill: 'var(--ink-paper)' }} strokeWidth={1.1} />
          ))}
        </g>
      ))}
      <path d={`M${x + 22} ${top + 132}Q${x + 26} ${top + 82} ${x + 28} ${arms[1] - 9}M${x + 40} ${top + 132}Q${x + 36} ${top + 72} ${x + 28} ${arms[0] - 9}`} strokeWidth={1} />
      <path d={`M${x + 5} ${top + 156}h5v6h-5M${x + 5} ${top + 200}h5v6h-5`} strokeWidth={1.3} />
      <rect x={x + 9} y={top + 144} width={42} height={76} rx={4} style={{ fill: 'var(--wash-metal)' }} strokeWidth={1.6} />
      <path d={`M${x + 8} ${top + 146}Q${x + 30} ${top + 135} ${x + 52} ${top + 146}`} strokeWidth={1.4} />
      <path d={`M${x + 22} ${top + 140}V${top + 132}M${x + 40} ${top + 140}V${top + 132}`} strokeWidth={1.6} />
      <path d={fins} strokeWidth={0.9} />
      <path d={Array.from({ length: 18 }, (_, k) => `M${x + 44} ${top + 152 + k * 3.6}h5`).join('')} strokeWidth={0.7} />
    </g>
  )
}

/* ---- Kid with a bat (cricket) ----------------------------------------- */

function Kid({ at: { x, y } }: { at: Spot }) {
  const shorts = Array.from({ length: 3 }, (_, k) => `M${x - 5} ${y - 20 + k * 2}H${x + 5}`).join('')
  return (
    <g {...LINE}>
      <path d={`M${x - 4} ${y}L${x - 3} ${y - 16}M${x + 4} ${y}L${x + 2} ${y - 16}M${x - 7} ${y}h4M${x + 3} ${y}h4`} strokeWidth={1.8} />
      <path d={`M${x - 6} ${y - 16}L${x + 5} ${y - 16}L${x + 6} ${y - 22}L${x - 6} ${y - 22}Z`} style={{ fill: 'var(--ink-paper)' }} strokeWidth={1.3} />
      <path d={shorts} strokeWidth={0.8} />
      <path d={`M${x - 7} ${y - 22}L${x + 6} ${y - 22}L${x + 5} ${y - 36}Q${x} ${y - 38} ${x - 6} ${y - 36}Z`} style={{ fill: 'var(--wash-shirt)' }} strokeWidth={1.4} />
      <path d={[-4, -1.5, 1, 3.5].map((dx) => `M${x + dx} ${y - 35}V${y - 23}`).join('')} strokeWidth={0.7} />
      <path d={`M${x - 6} ${y - 34}L${x + 4} ${y - 29}L${x + 10} ${y - 33}`} strokeWidth={1.6} />
      <circle cx={x - 1} cy={y - 43} r={5.5} style={{ fill: 'var(--ink-paper)' }} strokeWidth={1.4} />
      <path d={`M${x - 6.5} ${y - 44}Q${x - 1} ${y - 52} ${x + 4.5} ${y - 44}Q${x - 1} ${y - 47} ${x - 6.5} ${y - 44}Z`} style={{ fill: 'var(--ink-line)' }} strokeWidth={1} />
      <path d={`M${x + 9} ${y - 33}L${x + 15} ${y - 45}`} strokeWidth={1.8} />
      <path d={`M${x + 14} ${y - 44}L${x + 18} ${y - 47}L${x + 30} ${y - 68}Q${x + 28} ${y - 72} ${x + 25} ${y - 70}Z`} style={{ fill: 'var(--wash-wood)' }} strokeWidth={1.3} />
    </g>
  )
}

/* ---- Satellite dish --------------------------------------------------- */

function Dish({ at: { x, y } }: { at: Spot }) {
  const cx = x + 2
  const cy = y - 22
  return (
    <g {...LINE}>
      <path d={`M${x} ${y}V${y - 15}M${x - 6} ${y}H${x + 6}`} strokeWidth={1.6} />
      <g transform={`rotate(-35 ${cx} ${cy})`}>
        <ellipse cx={cx} cy={cy} rx={15} ry={6.5} style={{ fill: 'var(--ink-paper)' }} strokeWidth={1.5} />
        <path d={`M${cx - 10} ${cy + 1}Q${cx} ${cy + 5} ${cx + 10} ${cy + 1}M${cx - 6} ${cy + 3}Q${cx} ${cy + 5.5} ${cx + 6} ${cy + 3}`} strokeWidth={0.8} />
      </g>
      <path d={`M${cx} ${cy}L${cx + 13} ${cy - 11}`} strokeWidth={1.2} />
      <circle cx={cx + 14} cy={cy - 12} r={1.8} style={{ fill: 'var(--ink-line)' }} stroke="none" />
    </g>
  )
}

/* ---- Rickshaw --------------------------------------------------------- */

function Rickshaw({ at: { x, y } }: { at: Spot }) {
  // Side view, facing right: a hatched canopy, an open passenger bay, the
  // driver's nose sloping down to one front wheel.
  const canopy = Array.from({ length: 9 }, (_, k) => `M${x - 54 + (k < 2 ? 4 - k * 2 : 0)} ${y - 70 + k * 2.6}H${x + 34 - (k < 2 ? 6 - k * 3 : 0)}`).join('')
  const body = Array.from({ length: 12 }, (_, k) => `M${x - 52 + k * 9} ${y - 14}L${x - 46 + k * 9} ${y - 24}`).join('')
  const wheel = (cx: number, r: number) => (
    <g key={cx}>
      <circle cx={cx} cy={y - r} r={r} style={{ fill: 'var(--ink-paper)' }} strokeWidth={1.8} />
      <circle cx={cx} cy={y - r} r={r - 3} strokeWidth={0.8} />
      <circle cx={cx} cy={y - r} r={2.4} style={{ fill: 'var(--ink-line)' }} stroke="none" />
    </g>
  )
  return (
    <g {...LINE}>
      <path d={`M${x - 66} ${y + 1}H${x + 70}M${x - 52} ${y + 4}H${x + 56}`} strokeWidth={0.8} opacity={0.7} />
      <path
        d={`M${x - 58} ${y - 48}L${x - 58} ${y - 18}Q${x - 58} ${y - 12} ${x - 52} ${y - 12}L${x + 56} ${y - 12}Q${x + 62} ${y - 13} ${x + 60} ${y - 20}L${x + 50} ${y - 40}Q${x + 44} ${y - 52} ${x + 36} ${y - 56}L${x + 36} ${y - 48}Z`}
        style={{ fill: 'var(--wash-rickshaw)' }}
        strokeWidth={1.8}
      />
      <path d={`M${x - 58} ${y - 48}C${x - 58} ${y - 66} ${x - 50} ${y - 74} ${x - 30} ${y - 74}L${x + 18} ${y - 74}C${x + 32} ${y - 74} ${x + 38} ${y - 66} ${x + 38} ${y - 56}Z`} style={{ fill: 'var(--ink-paper)' }} strokeWidth={1.8} />
      <path d={canopy} strokeWidth={0.9} />
      <path d={`M${x - 52} ${y - 46}L${x - 52} ${y - 26}L${x - 4} ${y - 26}L${x - 4} ${y - 46}`} style={{ fill: 'var(--ink-paper)' }} strokeWidth={1.3} />
      <path d={`M${x - 46} ${y - 32}Q${x - 28} ${y - 36} ${x - 10} ${y - 32}M${x + 2} ${y - 46}L${x + 2} ${y - 22}`} strokeWidth={1.1} />
      <path d={`M${x + 36} ${y - 56}L${x + 48} ${y - 38}M${x + 24} ${y - 40}l8 -4h6`} strokeWidth={1.2} />
      <path d={body} strokeWidth={0.8} />
      {wheel(x - 32, 11)}
      {wheel(x + 46, 9)}
    </g>
  )
}

/* ---- A note pinned to the water tank ---------------------------------- */

function Note({ at: { x, y } }: { at: Spot }) {
  return (
    <g {...LINE} transform={`rotate(-6 ${x} ${y})`}>
      <rect x={x - 11} y={y - 13} width={22} height={26} rx={1} style={{ fill: 'var(--wash-note)' }} strokeWidth={1.2} />
      <path d={`M${x - 7} ${y - 5}h13M${x - 7} ${y}h9M${x - 7} ${y + 5}h11`} strokeWidth={0.9} />
      <circle cx={x} cy={y - 11} r={2.2} style={{ fill: 'var(--ink-line)' }} stroke="none" />
    </g>
  )
}

/* ---- The constellation (night) ----------------------------------------- */

const STARS: [number, number][] = [
  [0, 0],
  [34, -14],
  [70, -6],
  [102, -24],
  [128, 4],
  [96, 22],
  [58, 30],
]
const STAR_LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6]] as const

function sparkle(x: number, y: number, r: number) {
  return `M${x} ${y - r}L${x + r * 0.25} ${y - r * 0.25}L${x + r} ${y}L${x + r * 0.25} ${y + r * 0.25}L${x} ${y + r}L${x - r * 0.25} ${y + r * 0.25}L${x - r} ${y}L${x - r * 0.25} ${y - r * 0.25}Z`
}

function Constellation({ at: { x, y } }: { at: Spot }) {
  const p = STARS.map(([dx, dy]) => [x + dx, y + dy] as const)
  return (
    <g>
      <path
        d={STAR_LINKS.map(([a, b]) => `M${p[a][0]} ${p[a][1]}L${p[b][0]} ${p[b][1]}`).join('')}
        {...LINE}
        strokeWidth={0.9}
        strokeDasharray="3 4"
        opacity={0.7}
      />
      {p.map(([sx, sy], i) => (
        <path key={i} d={sparkle(sx, sy, i === 3 ? 7 : 5)} style={{ fill: 'var(--ink-line)' }} />
      ))}
    </g>
  )
}

/* ---- All of them ------------------------------------------------------- */

export function InkEggs({ compact, night }: { compact: boolean; night: boolean }) {
  const kite = at(EGG_SPOTS.kite, compact)
  const rival = at(EGG_SPOTS.rivalKite, compact)
  const chai = at(EGG_SPOTS.chai, compact)
  const pole = at(EGG_SPOTS.pole, compact)
  const kid = at(EGG_SPOTS.cricket, compact)
  const dish = at(EGG_SPOTS.dish, compact)
  const rickshaw = at(EGG_SPOTS.rickshaw, compact)
  const note = at(EGG_SPOTS.note, compact)
  const stars = at(EGG_SPOTS.stars, compact)
  return (
    <g className="ink-eggs">
      <Egg id={EGG_IDS.pole} label="The transformer on the pole" hit={[pole.x - 36, (compact ? 240 : 28) - 8, 92, pole.y - (compact ? 240 : 28) + 8]}>
        <Pole at={pole} top={compact ? 240 : 28} />
      </Egg>
      <Egg id={EGG_IDS.rivalKite} label="" hit={[0, 0, 0, 0]}>
        <Kite at={rival} s={0.7} to={{ x: rival.x - 170, y: 520 }} wash="var(--wash-kite-2)" hatchRight />
      </Egg>
      <Egg id={EGG_IDS.kite} label="The kite" hit={[kite.x - 30, kite.y - 36, 60, 130]}>
        <Kite at={kite} s={1} to={compact ? { x: 640, y: 512 } : { x: 330, y: 452 }} wash="var(--wash-kite)" />
      </Egg>
      <Crows compact={compact} />
      <Egg id={EGG_IDS.dish} label="The satellite dish" hit={[dish.x - 18, dish.y - 40, 40, 42]}>
        <Dish at={dish} />
      </Egg>
      <Egg id={EGG_IDS.chai} label="The cup of chai" hit={[chai.x - 14, chai.y - 40, 28, 42]}>
        <Chai at={chai} />
      </Egg>
      <Egg id={EGG_IDS.note} label="The note pinned to the water tank" hit={[note.x - 16, note.y - 18, 32, 36]}>
        <Note at={note} />
      </Egg>
      <Egg id={EGG_IDS.cricket} label="The kid with the bat" hit={[kid.x - 12, kid.y - 74, 46, 76]}>
        <Kid at={kid} />
      </Egg>
      <Egg id={EGG_IDS.rickshaw} label="The rickshaw" hit={[rickshaw.x - 62, rickshaw.y - 78, 128, 80]}>
        <Rickshaw at={rickshaw} />
      </Egg>
      {night && (
        <Egg id={EGG_IDS.stars} label="The stars" hit={[stars.x - 10, stars.y - 34, 150, 74]}>
          <Constellation at={stars} />
        </Egg>
      )}
    </g>
  )
}
