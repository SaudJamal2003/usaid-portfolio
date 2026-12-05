import { createElement } from 'react'
import type { MasonryLook } from '../shared/masonryLook'
import { InkCaseFrame } from './InkCaseFrame'

/* Sketch's case study cards: no frame of their own but the hand-drawn
   one, the name chip outlined in ink, the tags filled with it, both in
   the sketch serif. In the sketch chunk only. */

export const INK_LOOK: MasonryLook = {
  frameClass: '',
  frame: (index) => createElement(InkCaseFrame, { seed: (index + 1) * 97 }),
  nameChipClass: 'border border-ink-line bg-bg font-serif text-[14px] font-normal text-ink-line',
  tagChipClass: 'border border-ink-line bg-ink-line font-serif text-[14px] font-normal text-bg',
}
