import { experience, proof } from '../../content/site'

/* The home page's numbers, as data: the figures, their captions and the
   cells each mode draws them with (shared/Counters.tsx has the doc). */

export type CellState = 'on' | 'plus' | 'off'
export type Cell = { col: number; row: number; state: CellState; order: number }

export type Counter = {
  id: 'downloads' | 'societies' | 'companies'
  value: number
  suffix: string
  label: string
  caption: string
  /** What the drawing shows, for screen readers. */
  description: string
  cols: number
  rows: number
  cells: Cell[]
  /** Per column, how many cells are on (towers and steps). */
  heights: number[]
}

export const format = (n: number) => n.toLocaleString('en-US')

/** Columns of cells standing on the bottom row; the rest of the grid off.
    Lit column by column, bottom up. */
function columns(heights: number[], rows: number): Cell[] {
  const cells: Cell[] = []
  let order = 0
  heights.forEach((h, col) => {
    for (let k = 0; k < rows; k++) {
      const row = rows - 1 - k
      cells.push({ col, row, state: k < h ? 'on' : 'off', order: k < h ? order++ : -1 })
    }
  })
  return cells
}

/* 28 squares, one per 1,000 downloads, four rows of seven from the bottom,
   and one outlined square on top for the "+". */
function downloadCells(squares: number, plus: boolean): Pick<Counter, 'cols' | 'rows' | 'cells' | 'heights'> {
  const cols = 7
  const full = Math.ceil(squares / cols)
  const rows = full + (plus ? 1 : 0)
  const cells: Cell[] = []
  let order = 0
  for (let k = 0; k < rows; k++) {
    const row = rows - 1 - k
    for (let col = 0; col < cols; col++) {
      const n = k * cols + col
      const state: CellState = n < squares ? 'on' : plus && n === full * cols ? 'plus' : 'off'
      cells.push({ col, row, state, order: state === 'off' ? -1 : order++ })
    }
  }
  return { cols, rows, cells, heights: [] }
}

/** A skyline's heights: fixed, so it is the same drawing every visit. */
const SKYLINE = [3, 5, 2, 4, 3, 5, 4, 2, 4, 3]

export function useCounters(): Counter[] {
  const downloads = proof.quickPassDownloads
  const societies = proof.quickPassSocieties
  const companies = experience.length
  const squares = Math.floor(downloads.value / 1000)
  const towers = Math.floor(societies.value / 50)
  const skyline = Array.from({ length: towers }, (_, k) => SKYLINE[k % SKYLINE.length])
  const steps = Array.from({ length: companies }, (_, k) => k + 1)
  const list: Counter[] = [
    {
      id: 'downloads',
      value: downloads.value,
      suffix: downloads.suffix ?? '',
      label: downloads.label,
      caption: '1 square = 1,000',
      description: `${squares} filled squares and one outlined square: ${format(downloads.value)}${downloads.suffix ?? ''} downloads, one square for every 1,000`,
      ...downloadCells(squares, Boolean(downloads.suffix)),
    },
    {
      id: 'societies',
      value: societies.value,
      suffix: societies.suffix ?? '',
      label: societies.label,
      caption: '1 tower = 50 societies',
      description: `A skyline of ${towers} towers: ${format(societies.value)}${societies.suffix ?? ''} societies, one tower for every 50`,
      cols: towers,
      rows: Math.max(...skyline),
      cells: columns(skyline, Math.max(...skyline)),
      heights: skyline,
    },
    {
      id: 'companies',
      value: companies,
      suffix: '',
      label: companies === 1 ? 'company' : 'companies',
      caption: '1 step = 1 company',
      description: `${companies} steps rising from 1 to ${companies} squares tall: ${companies} ${companies === 1 ? 'company' : 'companies'}, one step each`,
      cols: companies,
      rows: companies,
      cells: columns(steps, companies),
      heights: steps,
    },
  ]
  return list.filter((c) => c.value > 0)
}

/** The cells' place in the lighting order, for the CSS stagger. */
export const cellDelay = (order: number) => ({ ['--i' as string]: order })
