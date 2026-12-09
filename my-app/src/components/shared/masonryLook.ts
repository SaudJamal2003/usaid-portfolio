import type { ReactNode } from 'react'

/* How the case study cards look (shared/WorkMasonry.tsx): the default
   frame and chips here, sketch's in home/inkLook.ts. */

/** A card's image in another look: its own files, the card's size. */
export type LookCover = { src: string; srcSet: { src: string; width: number }[]; alt?: string }

export type MasonryLook = {
  /** The frame round the image. */
  frameClass: string
  /** Drawn over the frame, as big as it. */
  frame?: (index: number) => ReactNode
  nameChipClass: string
  tagChipClass: string
  /** The "Coming soon" pill (centred), the same where the card has a video
      (small, bottom right) and the "Preview" pill (top left). */
  soonPillClass: string
  soonSmallClass: string
  previewPillClass: string
  /** Whether hovering plays a card's video: it is of the default picture. */
  video?: boolean
  /** /work's filter buttons (WorkFilter.tsx): all, the chosen, the rest. */
  tabClass: string
  tabOnClass: string
  tabOffClass: string
  /** Images by card slug, in place of the card's own cover. */
  covers?: Record<string, LookCover>
}

export const DEFAULT_LOOK: MasonryLook = {
  frameClass: 'rounded-[14px] border-[0.5px] border-hairline-strong bg-surface shadow-[var(--shadow-frame)]',
  nameChipClass: 'border border-ink bg-surface text-ink',
  tagChipClass: 'border border-transparent bg-ink text-bg',
  soonPillClass: 'rounded-full border border-hairline bg-surface px-3 py-1 text-[13px] font-medium leading-5 text-ink',
  soonSmallClass: 'rounded-full border border-hairline bg-surface px-2 py-[3px] text-[12px] font-medium leading-4 text-ink',
  previewPillClass: 'rounded-full border border-hairline bg-surface px-2 py-[3px] text-[11px] leading-[14px] text-ink-2',
  video: true,
  // As the "Ask" chips in Recommendations.
  tabClass: 'rounded-full text-[14px] font-medium',
  tabOnClass: 'bg-ink text-bg',
  tabOffClass: 'bg-raised text-ink hover:bg-raised-strong',
}
