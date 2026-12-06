import type { CSSProperties } from 'react'
import type { EggId } from '../../eggs/registry'
import type { BodyTrack } from '../../theme/timeOfDay'

/* Where everything in the engraved hero sits, in the engraving's own pixels
   (viewBox 0 0 2172 724, the source art in scripts/art). The scene scales
   the whole frame, so these never change with the screen.

   Wide screens see the whole engraving. Phones (COMPACT) see about x 543
   to 1629, the clock tower in the middle, and swipe sideways for the rest. */

export const SCENE_W = 2172
export const SCENE_H = 724

/** Narrower than this, the band is 260px tall and crops to the middle. */
export const COMPACT_QUERY = '(max-width: 779px)'

export type Spot = { x: number; y: number }

/** Rotate or scale about a point in the scene's own pixels. */
export const pivot = (x: number, y: number): CSSProperties => ({ transformBox: 'view-box', transformOrigin: `${x}px ${y}px` })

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

/* The sun's path through the clear sky right of the tower.
   The band crops the top of the art a little on wide screens (it is 30vw
   tall, the art a third of the width), so nothing sits above about y 80. */
export const BODY_TRACK_WIDE: BodyTrack = { x0: 1200, x1: 1520, horizon: 330, zenith: 150 }
export const BODY_TRACK_NARROW: BodyTrack = { x0: 1180, x1: 1540, horizon: 400, zenith: 235 }

/* The eggs drawn in ink over the engraving. Each spot is the object's
   anchor: for things that stand on something (cup, dish, TV, kid, rickshaw,
   pole, tank) the point where they meet it; for things in the air, the
   centre. One set of places for every screen: phones show the middle of
   the frame and pan sideways (EngravingScene) to reach the rest. */
export const EGG_SPOTS = {
  /** My kite (marigold); its string runs down to the left roof. */
  kite: { x: 690, y: 130 },
  /** The rival kite, smaller, its string to the middle roofs. */
  rivalKite: { x: 925, y: 168 },
  /** A cutting-chai glass on the left roof's front ledge. */
  chai: { x: 372, y: 470 },
  /** Three crows on the left wires (x only; y comes from the wire). */
  crows: { x: 112, y: 0 },
  /** Pole and transformer at the left edge; the wires end on it. */
  pole: { x: 16, y: 660 },
  /** A kid with a bat on the right roof. */
  cricket: { x: 1978, y: 500 },
  /** A satellite dish on the left roof, between the tanks. */
  dish: { x: 128, y: 466 },
  /** The old TV the dish feeds, on the same roof right of the big tank. */
  tv: { x: 300, y: 452 },
  /** A rickshaw on the ground line, in front of the middle-left blocks. */
  rickshaw: { x: 600, y: 622 },
  /** A note pinned to the big water tank on the left roof. */
  note: { x: 182, y: 418 },
  /** The water tank on the right roof: centre of its top rim, and its base. */
  tank: { x: 2079, y: 470 },
} satisfies Record<string, Spot>

/* Phones: the header (logo, tracker, contact) covers the band's top 72px,
   about y 200 in the scene. The pole stops short of it, and the kites and
   crows sit lower: the kites lower in the sky, the crows further along the
   wires, where they hang lower. */
export const POLE_TOP = { wide: 28, compact: 240 }
export const COMPACT_SPOTS = {
  kite: { x: 700, y: 268 },
  rivalKite: { x: 905, y: 250 },
  crowsX: 330,
}

/** Which registry egg each drawn object counts as. */
export const EGG_IDS = {
  kite: 'kite',
  chai: 'chai',
  crows: 'crows',
  pole: 'load-shedding',
  cricket: 'cricket',
  dish: 'dish',
  rickshaw: 'rickshaw',
  note: 'note',
  tank: 'tank',
  palm: 'palm',
  clock: 'clock',
  pigeons: 'hicks',
  washing: 'washing-line',
  puddle: 'puddle',
  haze: 'haze-wipe',
} as const satisfies Record<string, EggId>

/* The four later eggs (MoreEggs.tsx). */
export const MORE_SPOTS = {
  /** Seven pigeons on the clock tower's ledges (their feet), left to right:
      the cornice, the balcony rail, the belfry's cornice, then the ledge
      under the dome. They climb steeply, then level out: Hick's law. */
  pigeons: [
    [1021, 377],
    [1031, 350],
    [1060, 281],
    [1074, 264],
    [1091, 263],
    [1108, 262],
    [1125, 262],
  ] as [number, number][],
  /** A washing line on the middle-left roof: its two posts and the roof. */
  washing: { x0: 540, x1: 614, roof: 504 },
  /** A puddle in the street under the trees (monsoon only): its centre. */
  puddle: { x: 880, y: 627 },
  /** The ceiling fan's window (in WINDOWS): load shedding stops it. */
  fanWindow: [1466, 601, 62, 44] as [number, number, number, number],
}

/* The palm on the right: its crown (traced from the art, scene px) and the
   point at the top of the trunk it sways about. The shake rotates a copy of
   the engraving clipped to this outline. */
export const PALM = {
  pivot: { x: 1820, y: 488 },
  crown: [
    [1660, 465], [1688, 375], [1740, 316], [1796, 306], [1873, 314], [1925, 355], [1964, 420],
    [1956, 488], [1922, 562], [1862, 578], [1836, 520], [1806, 520], [1760, 572], [1718, 566], [1674, 534],
  ] as [number, number][],
  /** Where a lost kite hangs in the fronds, and where it lands. */
  stuckKite: { x: 1712, y: 470 },
  ground: 640,
}

/* Windows: x, y, width, height. They go dark for load shedding. */
export const WINDOWS: [number, number, number, number][] = [
  [80, 537, 23, 53],
  [301, 527, 26, 60],
  [354, 533, 25, 58],
  [517, 578, 14, 30],
  [668, 588, 15, 26],
  [1190, 627, 60, 26],
  [1466, 601, 62, 44],
  [1558, 608, 26, 38],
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
