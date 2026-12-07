/* The work grid's bend, for tuning. ?bend=off in the URL turns it off. */
export const BEND = {
  /** The band at the top and at the bottom of the screen that bends, as a
      share of the viewport's height. The middle stays flat and sharp. */
  edgeZone: 0.26,
  /** How hard the sheet is squeezed along the scroll as it turns away,
      0 (none) to just under 1. */
  bendStrength: 0.8,
  /** Blur at the very edge of the screen, CSS px. */
  blurStrength: 18,
  /** How far the grid's outer sides swing out at the screen edge, CSS px.
      Never more than `bleed`. */
  flare: 24,
  /** The curve into the band: bend = distance ^ easing. 2 starts flat (no
      kink where the middle ends) and steepens toward the edge. */
  easing: 2,
  /** How far past the grid's sides the canvas may draw, CSS px. */
  bleed: 24,
  /** Strength on touch screens. */
  touch: 0.5,
  /** Below this, measured for `probeMs` at start, the effect switches off. */
  minFps: 50,
  probeMs: 1000,
  /** Frames drawn after the last scroll, ms. */
  settleMs: 300,
}
