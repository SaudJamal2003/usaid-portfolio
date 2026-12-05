import { Counters } from '../shared/Counters'
import { cellDelay, type Counter } from '../shared/counterData'

/* The numbers in sketch mode: the same three columns, copy and cells as
   the default site's (shared/Counters.tsx), drawn by hand in the
   engraving's ink on the paper. Squares inked with slightly wobbly edges
   (stroke only), towers outlined and hatched, the steps one pencil line;
   the figures in the sketch serif; a hand-drawn ink rule over each column.
   The squares ink in one by one as the section comes into view
   (sketch.css). In the sketch chunk only. */

const CELL = 10
const PITCH = CELL + 3

/** A fixed wobble, so the drawing is the same every visit. */
function jitter(seed: number, amount: number) {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((((h ^ (h >>> 16)) >>> 0) / 4294967296) * 2 - 1) * amount
}

/** A hand-drawn box: each corner a little off, each side a little bowed. */
function wobblyBox(x: number, y: number, w: number, h: number, seed: number) {
  const c = [
    [x + jitter(seed, 0.7), y + jitter(seed + 1, 0.7)],
    [x + w + jitter(seed + 2, 0.7), y + jitter(seed + 3, 0.7)],
    [x + w + jitter(seed + 4, 0.7), y + h + jitter(seed + 5, 0.7)],
    [x + jitter(seed + 6, 0.7), y + h + jitter(seed + 7, 0.7)],
  ]
  const side = (a: number[], b: number[], k: number) => {
    const mx = (a[0] + b[0]) / 2 + jitter(seed + 10 + k, 0.6)
    const my = (a[1] + b[1]) / 2 + jitter(seed + 20 + k, 0.6)
    return `Q${mx.toFixed(2)} ${my.toFixed(2)} ${b[0].toFixed(2)} ${b[1].toFixed(2)}`
  }
  // The pen overshoots where it started, as a hand does.
  return `M${c[0][0].toFixed(2)} ${c[0][1].toFixed(2)}${side(c[0], c[1], 0)}${side(c[1], c[2], 1)}${side(c[2], c[3], 2)}${side(c[3], c[0], 3)}l${(1.2 + jitter(seed + 30, 0.5)).toFixed(2)} ${jitter(seed + 31, 0.6).toFixed(2)}`
}

const INK = { fill: 'none', stroke: 'var(--ink-line)', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

function Squares({ counter: c }: { counter: Counter }) {
  return (
    <>
      {c.cells
        .filter((cell) => cell.state !== 'off')
        .map((cell) => {
          const x = cell.col * PITCH
          const y = cell.row * PITCH
          const seed = cell.col * 31 + cell.row * 7
          return (
            <g key={`${cell.col}-${cell.row}`} className="counter-cell" style={cellDelay(cell.order)}>
              <path d={wobblyBox(x + 0.8, y + 0.8, CELL - 1.6, CELL - 1.6, seed)} {...INK} strokeWidth={1.3} />
              {cell.state === 'plus' && <path d={`M${x + 5} ${y + 2.8}V${y + 7.2}M${x + 2.8} ${y + 5}H${x + 7.2}`} {...INK} strokeWidth={1.1} />}
            </g>
          )
        })}
    </>
  )
}

function Towers({ counter: c }: { counter: Counter }) {
  const height = c.rows * PITCH - 3
  return (
    <>
      {c.heights.map((h, col) => {
        const x = col * PITCH
        const top = height - (h * PITCH - 3)
        const tall = h * PITCH - 3
        // Hatching at 45 degrees, clipped to the tower.
        const lines = Array.from({ length: Math.ceil((tall + CELL) / 3.2) + 1 }, (_, k) => `M${x} ${top + k * 3.2}l${CELL} ${-CELL}`).join('')
        return (
          <g key={col} className="counter-cell" style={cellDelay(col)}>
            <clipPath id={`ink-tower-${col}`}>
              <rect x={x} y={top} width={CELL} height={tall} />
            </clipPath>
            <path d={lines} clipPath={`url(#ink-tower-${col})`} {...INK} strokeWidth={0.8} opacity={0.8} />
            <path d={wobblyBox(x + 0.6, top + 0.6, CELL - 1.2, tall - 0.6, col * 13 + 5)} {...INK} strokeWidth={1.3} />
          </g>
        )
      })}
    </>
  )
}

function Steps({ counter: c }: { counter: Counter }) {
  const height = c.rows * PITCH - 3
  // One pencil line up the steps, each tread and riser its own stroke, so
  // the steps draw in one by one.
  return (
    <>
      {c.heights.map((h, col) => {
        const x0 = col * PITCH
        const x1 = x0 + PITCH
        const y = height - h * PITCH + 1.5
        const prev = col === 0 ? height : height - (h - 1) * PITCH + 1.5
        const seed = col * 17 + 3
        return (
          <path
            key={col}
            className="counter-cell"
            style={cellDelay(col)}
            d={`M${x0 + jitter(seed, 0.4)} ${prev}L${x0 + jitter(seed + 1, 0.5)} ${y + jitter(seed + 2, 0.5)}Q${(x0 + x1) / 2} ${y + jitter(seed + 3, 0.8)} ${Math.min(x1, c.cols * PITCH - 1.5) + jitter(seed + 4, 0.4)} ${y + jitter(seed + 5, 0.5)}`}
            {...INK}
            strokeWidth={1.4}
            opacity={0.85}
          />
        )
      })}
      <path d={`M0 ${height}H${c.cols * PITCH - 1.5}`} {...INK} strokeWidth={0.9} opacity={0.5} />
    </>
  )
}

function InkDrawing({ counter: c }: { counter: Counter }) {
  const width = c.cols * PITCH - 3
  const height = c.rows * PITCH - 3
  return (
    <svg role="img" aria-label={c.description} viewBox={`-1 -1 ${width + 2} ${height + 2}`} width={width + 2} height={height + 2} className="block overflow-visible">
      {c.id === 'downloads' ? <Squares counter={c} /> : c.id === 'societies' ? <Towers counter={c} /> : <Steps counter={c} />}
    </svg>
  )
}

/** The hand-drawn rule over each column, stretched to its width. */
function InkRule() {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 6" preserveAspectRatio="none" className="absolute inset-x-0 -top-[3px] h-[6px] w-full overflow-visible">
      <path d="M0.4 3.1Q14 2.2 27 3.3T55 2.7T82 3.4T99.6 2.8" {...INK} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function InkCounters() {
  return <Counters className="ink-counters" drawing={(c) => <InkDrawing counter={c} />} rule={<InkRule />} figureClass="font-serif text-[clamp(44px,4.8vw,60px)]" />
}
