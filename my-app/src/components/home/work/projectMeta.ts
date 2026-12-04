/* Presentation details for the case study carousel that content.json has no
   fields for. Keyed by project slug (the `slug` in content.json, which the
   last-resort list in Work.tsx uses too).

   Every field is optional: a project with no entry here still renders, just
   with its plain description, no tags and the neutral card colour. */

export type ProjectMeta = {
  /** Under NDA: blurred cover, "email me for details", the card opens an
      email instead of a case study. Set from `work.ndaSlugs` in site.ts. */
  nda?: boolean
  /** Small grey pills under the project name. */
  tags?: string[]
  /** Replaces the content.json short description in the caption, when set. An empty
      string hides the sentence (for placeholder copy that shouldn't show). */
  result?: string
  /** Phrase inside the caption sentence to highlight. Must match the text
      exactly; if it isn't found, the sentence renders unhighlighted. */
  highlight?: string
  /** Logo shown before the name. Import the file and set it here:
        import karoCarLogo from '../../../assets/logos/karo-car.svg'
        logo: { src: karoCarLogo, width: 24, height: 24 } */
  logo?: { src: string; width: number; height: number }
  /** Card fill while the cover loads; matches the cover's own background. */
  background?: string
  /** Which part of the cover stays in frame when it's cropped to the card
      (2:1 on desktop, 1.8:1 on mobile), as CSS object-position fractions
      (0 = left/top, 1 = right/bottom). */
  focus?: { x: number; y: number }
  /** Extra crop for covers with their own margin (e.g. a mockup on a
      coloured background), so the device fills the card edge to edge.
      Defaults to COVER_ZOOM (1.08). */
  zoom?: number
  /** A short muted loop for the /work card. Put the file in public/ (e.g.
      public/work/karo-car.mp4) and set video: '/work/karo-car.mp4'. The
      cover is its poster; on desktop it plays while the card is centred or
      hovered and pauses off screen; on phones and with reduced motion it
      waits for its play button. Never shown on NDA cards. */
  video?: string
}

export const PROJECT_META: Record<string, ProjectMeta> = {
  'shukar-hai-project': {
    tags: ['Web', 'Non-profit', 'Donations'],
    highlight: 'more personal and purposeful',
    background: '#f7893d',
    // The cover is a browser mockup on an orange background: crop in far
    // enough that no orange shows, even at full parallax drift, keeping
    // the headline in frame.
    zoom: 1.22,
    focus: { x: 0.5, y: 0.3 },
  },
  cricpr: {
    tags: ['Mobile app', 'Sports', 'Live scoring'],
    highlight: 'faster, clearer, and easier to manage',
    background: '#3fd9a2',
    focus: { x: 0.5, y: 0.45 },
  },
  sprinto: {
    tags: ['SaaS', 'Dashboard'],
    highlight: 'projects, people, operations',
    background: '#7a3ff0',
    focus: { x: 0.5, y: 0.15 },
  },
  'karo-car': {
    tags: ['Mobile app', 'Car rental'],
    // TODO(usaid): Karo Car needs its one-line result. The content.json description is
    // still placeholder copy ("Voice that finally works is here..."), so the
    // caption shows no sentence until this is filled in. Replace '' with the
    // real line and set `highlight` to the phrase in it to emphasise, e.g.
    //   result: 'I designed Karo Car, a ... for ...',
    //   highlight: '...',
    result: '',
    background: '#2fc6c0',
    focus: { x: 0.5, y: 0.4 },
  },
}

/* The bundled fallback list names projects, not slugs. */
export const FALLBACK_SLUGS: Record<string, string> = {
  'Shukar hai': 'shukar-hai-project',
  CricPR: 'cricpr',
  Sprinto: 'sprinto',
  'Karo Car': 'karo-car',
}
