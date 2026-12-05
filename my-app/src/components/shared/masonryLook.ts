import type { ReactNode } from 'react'

/* How the case study cards look (shared/WorkMasonry.tsx): the default
   frame and chips here, sketch's in home/inkLook.ts. */

export type MasonryLook = {
  /** The frame round the image. */
  frameClass: string
  /** Drawn over the frame, as big as it. */
  frame?: (index: number) => ReactNode
  nameChipClass: string
  tagChipClass: string
}

export const DEFAULT_LOOK: MasonryLook = {
  frameClass: 'rounded-[14px] border-[0.5px] border-hairline-strong bg-surface shadow-[var(--shadow-frame)]',
  nameChipClass: 'border border-ink bg-surface text-ink',
  tagChipClass: 'border border-transparent bg-ink text-bg',
}
