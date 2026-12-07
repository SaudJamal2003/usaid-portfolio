import { createElement } from 'react'
import { caseStudies } from '../../content/site'
import type { LookCover, MasonryLook } from '../shared/masonryLook'
import type { RecPanel } from './Recommendations'
import { InkCaseFrame } from './InkCaseFrame'

/* Sketch's case study cards: no frame of their own but the hand-drawn
   one, the name chip outlined in ink, the tags filled with it, the pills
   outlined in ink on paper, all in the sketch serif. Each card's image is
   its sky drawn in ink (scripts/card-skies.mjs --sketch:
   public/work/<slug>/sketch*.webp), Dayframe's and Shukar Hai's screens on
   theirs. Only this file names those images, and it is in the sketch chunk
   only, so the default modes never request them. */

const sketchCover = (slug: string, alt?: string): LookCover => ({
  src: `/work/${slug}/sketch-1200.webp`,
  alt,
  srcSet: [
    { src: `/work/${slug}/sketch-800.webp`, width: 800 },
    { src: `/work/${slug}/sketch-1200.webp`, width: 1200 },
    { src: `/work/${slug}/sketch.webp`, width: 1600 },
  ],
})

/* The images' alt text, where the card's own speaks of its pixel sky. */
const SKETCH_ALT: Record<string, string> = {
  'shukar-hai': (caseStudies.find((c) => c.slug === 'shukar-hai')?.cover?.alt ?? '').replace('on a golden pixel sky', 'on a sky drawn in ink'),
}

const PILL = 'rounded-[14px_10px_15px_9px/10px_14px_9px_15px] border border-ink-line bg-bg font-serif font-normal text-ink-line'

export const INK_LOOK: MasonryLook = {
  frameClass: '',
  frame: (index) => createElement(InkCaseFrame, { seed: (index + 1) * 97 }),
  nameChipClass: 'border border-ink-line bg-bg font-serif text-[14px] font-normal text-ink-line',
  tagChipClass: 'border border-ink-line bg-ink-line font-serif text-[14px] font-normal text-bg',
  soonPillClass: `${PILL} px-3 py-1 text-[15px] leading-5`,
  previewPillClass: `${PILL} px-2 py-[3px] text-[13px] leading-4`,
  covers: Object.fromEntries(caseStudies.filter((c) => c.cover).map((c) => [c.slug, sketchCover(c.slug, SKETCH_ALT[c.slug])])),
}

/* The Recommendations backdrop in ink (scripts/rec-panel.mjs), likewise
   named only here. */
export const INK_REC_PANEL: RecPanel = {
  wide: [
    { src: '/home/recommendations/sketch-800.webp', width: 800 },
    { src: '/home/recommendations/sketch-1200.webp', width: 1200 },
    { src: '/home/recommendations/sketch.webp', width: 1600 },
  ],
  tall: '/home/recommendations/sketch-tall.webp',
  pixelated: false,
}
