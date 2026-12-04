import type { EggId } from '../../eggs/registry'
import type { BodyTrack } from '../../theme/timeOfDay'

/* Where everything in the engraved hero sits, in the engraving's own pixels
   (viewBox 0 0 2172 724, the source art in scripts/art). The scene scales
   the whole frame, so these never change with the screen.

   Wide screens see the whole engraving. Phones (COMPACT) see only about x
   543 to 1629, the clock tower in the middle, so every egg that lives
   outside that strip has a `compact` place inside it. */

export const SCENE_W = 2172
export const SCENE_H = 724

/** Narrower than this, the band is 260px tall and crops to the middle. */
export const COMPACT_QUERY = '(max-width: 779px)'

export type Spot = { x: number; y: number }
type Placed = Spot & { compact?: Spot }

/** Pick the spot for the current layout. */
export const at = (p: Placed, compact: boolean): Spot => (compact && p.compact ? p.compact : p)

/* The two wires in the engraving, top-left, fitted from the art:
   y = a x^2 + b x + c. The crows sit on them. */
export const WIRES = {
  upper: [-0.000204, 0.663374, 59.11],
  lower: [-0.000272, 0.625, 123.13],
} as const
export const wireY = (wire: keyof typeof WIRES, x: number) => {
  const [a, b, c] = WIRES[wire]
  return a * x * x + b * x + c
}

/* The clock faces on the tower (centre, radius inside the outer ring).
   scripts/generate-engraving.py clears the art inside these circles. The
   left face lost its numerals with its hands, so the scene redraws ticks
   there; the right face keeps its engraved numerals. */
export const CLOCK_FACES = [
  { cx: 1060, cy: 428, r: 18, ticks: true },
  { cx: 1123, cy: 428, r: 15, ticks: false },
] as const

/* The sun's (and moon's) path through the clear sky right of the tower.
   The band crops the top of the art a little on wide screens (it is 30vw
   tall, the art a third of the width), so nothing sits above about y 80. */
export const BODY_TRACK_WIDE: BodyTrack = { x0: 1200, x1: 1520, horizon: 330, zenith: 150 }
export const BODY_TRACK_NARROW: BodyTrack = { x0: 1180, x1: 1540, horizon: 400, zenith: 235 }

/* The eggs drawn in ink over the engraving. Each spot is the object's
   anchor: for things that stand on something (cup, dish, kid, rickshaw,
   pole) the point where they meet it; for things in the air, the centre. */
export const EGG_SPOTS = {
  /** Main kite; its string runs down to the left roof. */
  kite: { x: 690, y: 130, compact: { x: 700, y: 268 } },
  /** The rival kite, smaller, its string to the middle roofs. */
  rivalKite: { x: 925, y: 168, compact: { x: 905, y: 205 } },
  /** A cutting-chai glass on the left roof's front ledge. */
  chai: { x: 372, y: 451, compact: { x: 728, y: 546 } },
  /** Three crows on the left wires (x only; y comes from the wire). */
  crows: { x: 112, y: 0, compact: { x: 1395, y: 529 } },
  /** Pole and transformer at the left edge; the wires end on it. */
  pole: { x: 16, y: 660, compact: { x: 608, y: 660 } },
  /** A kid with a bat on the right roof. */
  cricket: { x: 1978, y: 500, compact: { x: 1545, y: 530 } },
  /** A satellite dish on the left roof, between the tanks. */
  dish: { x: 128, y: 466, compact: { x: 598, y: 505 } },
  /** A rickshaw on the ground line, in front of the middle-left blocks. */
  rickshaw: { x: 600, y: 622, compact: { x: 760, y: 622 } },
  /** A note pinned to the big water tank on the left roof. (Not the tank at
      the tower's foot: the portrait sits over it at every size.) Phones
      don't see that roof; there it is pinned to the wall right of the
      portrait. */
  note: { x: 182, y: 418, compact: { x: 1478, y: 582 } },
  /** The constellation (night only), in clear sky. */
  stars: { x: 450, y: 110, compact: { x: 1385, y: 250 } },
} satisfies Record<string, Placed>

/** Which registry egg each drawn object counts as. */
export const EGG_IDS: Record<keyof typeof EGG_SPOTS, EggId | null> = {
  kite: 'kite',
  rivalKite: null,
  chai: 'chai',
  crows: 'crows',
  pole: 'load-shedding',
  cricket: 'cricket',
  dish: 'dish',
  rickshaw: 'rickshaw',
  note: 'note',
  stars: 'stars',
}

/* Windows that light up at night in Colour mode (and go dark for load
   shedding later): x, y, width, height. */
export const WINDOWS: [number, number, number, number][] = [
  [80, 537, 23, 53],
  [301, 527, 26, 60],
  [354, 533, 25, 58],
  [517, 578, 14, 30],
  [2092, 585, 66, 44],
]

/* Rough areas for the Colour washes, on top of the traced skyline
   (skyline.gen.ts): trees, the palm's crown, the tower's stone. */
export const WASH_AREAS = {
  trees: [
    { cx: 900, cy: 575, rx: 175, ry: 75 },
    { cx: 1375, cy: 540, rx: 135, ry: 45 },
  ],
  palm: { cx: 1814, cy: 398, rx: 118, ry: 82 },
  tower: { x: 1022, y: 155, w: 136, h: 450 },
}
