/* The 15 easter eggs of the engraved hero, in the brief's order. Names stay
   hidden in the tracker until found; hints are what "Show me a hint"
   reveals, one at a time. Thirteen count on touch screens: inspect and
   critique need a keyboard. */

export type EggId =
  | 'drag-sun'
  | 'kite'
  | 'chai'
  | 'crows'
  | 'load-shedding'
  | 'cricket'
  | 'dish'
  | 'rickshaw'
  | 'note'
  | 'clock'
  | 'palm'
  | 'tank'
  | 'inspect'
  | 'critique'
  | 'stars'

export type Egg = {
  id: EggId
  name: string
  hint: string
  /** Needs a keyboard: not counted on touch screens. */
  desktopOnly?: boolean
}

export const EGGS: Egg[] = [
  { id: 'drag-sun', name: 'Move the sun', hint: 'The sun (or the moon) moves if you hold on to it.' },
  { id: 'kite', name: 'Kite fight', hint: 'Two kites, one sky.' },
  { id: 'chai', name: 'Pour chai', hint: 'Someone left a cup on the left roof.' },
  { id: 'crows', name: 'Scatter the crows', hint: 'The crows on the wires are nervous.' },
  { id: 'load-shedding', name: 'Load shedding', hint: 'The transformer on the pole is overloaded.' },
  { id: 'cricket', name: 'Rooftop cricket', hint: 'A kid on the right roof needs a bowler.' },
  { id: 'dish', name: 'Dish and TV', hint: 'The satellite dish needs a nudge.' },
  { id: 'rickshaw', name: 'Rickshaw', hint: 'Something is parked down on the street.' },
  { id: 'note', name: 'Rewrite my note', hint: 'A note is pinned to a water tank.' },
  { id: 'clock', name: 'Clock tower', hint: 'What time is it in Karachi?' },
  { id: 'palm', name: 'Shake the palm', hint: 'Something is stuck in the palm tree.' },
  { id: 'tank', name: 'Water tank', hint: 'One water tank is too full.' },
  { id: 'inspect', name: 'Inspect mode', hint: 'Designers press I.', desktopOnly: true },
  { id: 'critique', name: 'Critique mode', hint: 'Press C to leave feedback.', desktopOnly: true },
  { id: 'stars', name: "Hick's law", hint: 'At night, the stars have something to say.' },
]
