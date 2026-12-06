import type { Weather } from '../theme/weather'

/* The 16 easter eggs of the engraved hero (sketch mode only), in the
   brief's order. Names stay hidden in the tracker until found; hints are
   what "Show me a hint" reveals, one at a time. Inspect and Critique were
   eggs; they are the header's tools in every mode now. Hick's law is the
   pigeons on the clock tower now (the night's constellation went with the
   night scene).

   Two only exist in one weather (the header's weather tool): they always
   count in the total, and the tracker says which weather each needs. */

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
  | 'hicks'
  | 'washing-line'
  | 'puddle'
  | 'haze-wipe'

export type Egg = {
  id: EggId
  name: string
  hint: string
  /** Needs a keyboard: not counted on touch screens. */
  desktopOnly?: boolean
  /** Only in the scene while this weather is on. */
  weather?: Weather
}

export const EGGS: Egg[] = [
  { id: 'drag-sun', name: 'Move the sun', hint: 'The sun moves if you hold on to it.' },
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
  { id: 'hicks', name: "Hick's law", hint: 'Pigeons are waiting on the clock tower.' },
  { id: 'washing-line', name: 'Washing line', hint: 'Laundry is drying on a roof, and the wind is up.' },
  { id: 'puddle', name: 'Monsoon puddle', hint: 'When the monsoon comes, the street floods a little.', weather: 'monsoon' },
  { id: 'haze-wipe', name: 'Wipe the haze', hint: 'On a hazy day, wipe a patch of sky clear.', weather: 'haze' },
]
