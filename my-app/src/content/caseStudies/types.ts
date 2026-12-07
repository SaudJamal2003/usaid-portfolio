/* A case study page (components/casePage/CasePage.tsx), one typed file per
   project in this folder, listed in index.ts.

   Only confirmed content goes in. A field left empty ('' or [] or left
   out) renders nothing on the public site, and the page still reads as
   complete without it. In development, /work/<slug>?draft=1 shows every
   empty slot as a dashed placeholder and lists what is missing.

   Images: put the files in public/work/<slug>/ and give each its real
   width and height (the page reserves the space, so nothing shifts). */

import type { CaseStudyCard } from '../site'

export type CaseMedia = {
  /** What the image should show. Only shown in the draft view, on the
      placeholder ("Image: <description>"), while src is empty. */
  description: string
  src?: string
  /** Required once src is set. */
  alt?: string
  /** One line under the image. */
  caption?: string
  width: number
  height: number
  /** Smaller copies of the same image, for srcset: { src, width }. The
      page sets sizes. src is still the fallback. */
  srcSet?: { src: string; width: number }[]
  /** A video instead of an image: src is the video, poster its first
      frame. It plays on click, muted, and never by itself. */
  video?: { poster: string }
  /** A short, muted loop over the image (the cover only): the image stays
      in the page as the poster and the largest paint; the loop is added
      after the page has loaded, plays only while in view, can be paused,
      and with reduced motion never starts. With Save-Data on it waits for
      Play. small: the same loop 800 wide, for viewports under 700px.
      label: one sentence on what the loop shows, for screen readers. */
  loop?: { webm: string; mp4: string; small?: { webm: string; mp4: string }; label: string }
}

export type CaseStudyPage = {
  slug: string
  /** The short name, on the name chip: "Dayframe". */
  name: string
  /** The page's headline. */
  title: string
  category?: CaseStudyCard['category']
  /** One line under the title. */
  summary?: string
  /** Up to three, as on the grid card. */
  tags: string[]
  cover?: CaseMedia
  facts: { role?: string; team?: string; timeline?: string; tools?: string; status?: string }
  inAMinute: { problem?: string; designed?: string; owned: string[]; outcome?: string }
  before: { text?: string; image?: CaseMedia }
  problem: {
    /** The lead-in, before the list. */
    text?: string
    /** Where it breaks down, as a numbered list. */
    points?: string[]
    /** One line after the list. */
    closing?: string
    quote?: { text: string; cite?: string }
  }
  /** Three to five. `rule` is the bold lead sentence, `why` the plain
      text after it. */
  rules: { rule: string; why?: string }[]
  solutions: {
    id: string
    title: string
    /** The decision, in one paragraph. A subsection with neither a
        decision nor an image stays off the public page. */
    decision?: string
    options?: string
    tradeoff?: string
    images: CaseMedia[]
  }[]
  system: { text?: string; image?: CaseMedia }
  build: { text?: string }
  /** Stats only when the numbers are real. */
  outcome: { stats: { value: string; label: string }[]; text?: string }
  reflection: string[]
  /** Slugs of other case studies; only published, live ones show. */
  next: string[]
  /** Optional password gate (components/casePage/Gate.tsx has how it
      works and its limits). `hash` is the SHA-256, in hex, of
      "<slug>:<password>"; never put the password itself here. */
  gate?: { enabled: boolean; message: string; hash: string }
  /** Off until the page is ready: reachable by its URL for review, but
      not linked from anywhere, marked noindex and left out of any
      sitemap. */
  published: boolean
}
