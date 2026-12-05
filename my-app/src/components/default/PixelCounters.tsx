import { Counters } from '../shared/Counters'
import { cellDelay, type Counter } from '../shared/counterData'

/* The numbers in light and dark: pixel drawings in the hero band's cells,
   square, 3px apart, in the display accent; the grid's empty cells in the
   strong border. A 1px rule in the text colour on top of each column, no
   cards. The structure, copy and motion are shared (shared/Counters.tsx). */

const CELL = 10
const PITCH = CELL + 3
/** The outlined "+" cell's stroke. */
const EDGE = 1.5

function PixelDrawing({ counter: c }: { counter: Counter }) {
  const width = c.cols * PITCH - 3
  const height = c.rows * PITCH - 3
  return (
    <svg role="img" aria-label={c.description} viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="block overflow-visible">
      {c.cells.map((cell) => {
        const x = cell.col * PITCH
        const y = cell.row * PITCH
        if (cell.state === 'off') return <rect key={`${cell.col}-${cell.row}`} x={x} y={y} width={CELL} height={CELL} style={{ fill: 'var(--hairline-strong)' }} />
        if (cell.state === 'plus')
          return (
            <rect
              key={`${cell.col}-${cell.row}`}
              className="counter-cell"
              x={x + EDGE / 2}
              y={y + EDGE / 2}
              width={CELL - EDGE}
              height={CELL - EDGE}
              fill="none"
              strokeWidth={EDGE}
              style={{ stroke: 'var(--accent-display)', ...cellDelay(cell.order) }}
            />
          )
        return <rect key={`${cell.col}-${cell.row}`} className="counter-cell" x={x} y={y} width={CELL} height={CELL} style={{ fill: 'var(--accent-display)', ...cellDelay(cell.order) }} />
      })}
    </svg>
  )
}

export function PixelCounters() {
  return (
    <Counters
      drawing={(c) => <PixelDrawing counter={c} />}
      rule={<span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-ink" />}
      figureClass="font-display text-[clamp(40px,4.4vw,56px)] font-medium tracking-[-0.045em]"
    />
  )
}
