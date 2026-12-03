/* The 15 easter eggs, in the brief's order. Names stay hidden in the tracker
   until found; hints are what "Show me a hint" reveals, one at a time. */

export type EggId =
  | 'drag-sun'
  | 'day-night'
  | 'weather'
  | 'chaand-raat'
  | 'kite'
  | 'chai'
  | 'crows'
  | 'load-shedding'
  | 'cricket'
  | 'dish'
  | 'rickshaw'
  | 'note'
  | 'inspect'
  | 'critique'
  | 'stars'

export type Egg = {
  id: EggId
  name: string
  hint: string
  /** Needs a keyboard: not counted on touch screens. */
  desktopOnly?: boolean
  /** Not in the compact (phone) scene: not counted there. */
  wideOnly?: boolean
}

export const EGGS: Egg[] = [
  { id: 'drag-sun', name: 'Drag the sun', hint: 'The sun moves if you hold on to it.' },
  { id: 'day-night', name: 'Day and night', hint: 'The dock has a switch for the lights. Or press N.' },
  { id: 'weather', name: 'Change the weather', hint: 'Karachi weather lives in the dock. Or press W.' },
  { id: 'chaand-raat', name: 'Chaand raat', hint: 'Check the night sky’s weather.' },
  { id: 'kite', name: 'Fly a kite', hint: 'A kite string is there to be pulled.' },
  { id: 'chai', name: 'Pour chai', hint: 'Someone left a cup on the ledge.' },
  { id: 'crows', name: 'Scatter the crows', hint: 'The crows on the roof are nervous.' },
  { id: 'load-shedding', name: 'Load shedding', hint: 'Every stairwell has a light switch.' },
  { id: 'cricket', name: 'Rooftop cricket', hint: 'A bat leans against the water tank.', wideOnly: true },
  { id: 'dish', name: 'Tune the dish', hint: 'The satellite dish is pointing the wrong way.' },
  { id: 'rickshaw', name: 'Rickshaw', hint: 'Something is parked down on the street.' },
  { id: 'note', name: 'Rewrite my note', hint: 'The note by my portrait isn’t final.' },
  { id: 'inspect', name: 'Inspect mode', hint: 'Designers press I.', desktopOnly: true },
  { id: 'critique', name: 'Critique mode', hint: 'Press C to leave feedback.', desktopOnly: true },
  { id: 'stars', name: 'Read the stars', hint: 'At night, the stars have something to say.' },
]
