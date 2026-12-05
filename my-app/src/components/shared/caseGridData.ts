import type { CaseLayout, CaseStudyCard } from '../../content/site'

/* The case study grid's layout rules (shared/CaseGrid.tsx): each card's
   slot shape, how many of the 12 columns it spans and at what ratio, per
   screen size. */

/** The grid's rhythm, a row at a time, repeating from the top. */
export const RHYTHM: CaseLayout[][] = [['wide', 'tall'], ['tall', 'wide'], ['banner'], ['std', 'std', 'std'], ['half', 'half']]

export type PlacedCard = CaseStudyCard & {
  layout: CaseLayout
  /** The two-digit number on the card. */
  number: string
  /** A tall card beside a wide one, on wide screens, takes the wide one's
      height rather than its own 4:5. */
  besideWide: boolean
}

/** Every card's slot. A card without a layout takes the next shape in the
    rhythm; a card with one that starts a row moves the rhythm on to the
    next row starting with that shape, so the cards after it carry on from
    there. */
export function placeCards(cards: CaseStudyCard[]): PlacedCard[] {
  let row = 0
  let slot = 0
  const placed = cards.map((card, i) => {
    let layout = card.layout
    if (layout && slot === 0) {
      const start = layout
      const next = RHYTHM.map((_, k) => (row + k) % RHYTHM.length).find((k) => RHYTHM[k][0] === start)
      if (next !== undefined) row = next
    }
    layout ??= RHYTHM[row][slot]
    const rowStart = i - slot
    slot += 1
    if (slot >= RHYTHM[row].length) {
      row = (row + 1) % RHYTHM.length
      slot = 0
    }
    return { ...card, layout, number: String(i + 1).padStart(2, '0'), besideWide: false, rowStart }
  })
  // A tall card stretches only with a wide one in its row.
  return placed.map(({ rowStart, ...card }) => ({
    ...card,
    besideWide: card.layout === 'tall' && placed.some((other) => other.rowStart === rowStart && other.layout === 'wide'),
  }))
}

/* Spans and ratios. Phones (under 720): every card full width at 4:3,
   tall at 4:5. Tablets (720 to 1279): wide, tall and banner full width,
   tall at 4:3; std and half half width. 1280 and up: as designed. */

export const SPAN: Record<CaseLayout, string> = {
  wide: 'col-span-12 xl:col-span-8',
  tall: 'col-span-12 xl:col-span-4',
  banner: 'col-span-12',
  std: 'col-span-12 min-[720px]:col-span-6 xl:col-span-4',
  half: 'col-span-12 min-[720px]:col-span-6',
}

export const RATIO: Record<CaseLayout, string> = {
  wide: 'aspect-[4/3] min-[720px]:aspect-[16/10]',
  tall: 'aspect-[4/5] min-[720px]:aspect-[4/3] xl:aspect-[4/5]',
  banner: 'aspect-[4/3] min-[720px]:aspect-[21/9]',
  std: 'aspect-[4/3]',
  half: 'aspect-[4/3] min-[720px]:aspect-[3/2]',
}

/** A tall card beside a wide one: on wide screens, the row's height. */
export const RATIO_BESIDE_WIDE = 'aspect-[4/5] min-[720px]:aspect-[4/3] xl:aspect-auto xl:flex-1'

/** The placeholder's ratio label at each size: phone, tablet, wide. */
export const RATIO_LABEL: Record<CaseLayout, [string, string, string]> = {
  wide: ['4:3', '16:10', '16:10'],
  tall: ['4:5', '4:3', '4:5'],
  banner: ['4:3', '21:9', '21:9'],
  std: ['4:3', '4:3', '4:3'],
  half: ['4:3', '3:2', '3:2'],
}

/** "Dayframe, Product build, coming soon": what a screen reader hears. */
export const cardLabel = (card: CaseStudyCard) => `${card.title}, ${card.type}${card.status === 'live' ? '' : ', coming soon'}`
