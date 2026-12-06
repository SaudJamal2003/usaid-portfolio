/* The eggs' ink: outlines in the engraving's blue, fills in paper. */
export const LINE = { fill: 'none', stroke: 'var(--ink-line)', strokeLinecap: 'round', strokeLinejoin: 'round' } as const
export const PAPER = { fill: 'var(--ink-paper)' } as const
export const INK = { fill: 'var(--ink-line)' } as const
