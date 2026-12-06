/* An image's smaller copies as a srcset string, and the sizes each place
   shows a cover at (the image's rendered width, inside its frame). */

export const srcSetOf = (list?: { src: string; width: number }[]) => (list?.length ? list.map((s) => `${s.src} ${s.width}w`).join(', ') : undefined)

/** A case study page's full-width image: the 1200px article, less its
    padding (24px, 32px from 1024px) and the mount's 6px frame. */
export const CASE_FULL_SIZES = '(min-width: 1200px) 1124px, (min-width: 1024px) calc(100vw - 76px), calc(100vw - 60px)'

/** A home grid card: one column under 1024px, two in the 70rem page
    from there, less padding, the 12px gap and the 6px frame. */
export const CARD_SIZES = '(min-width: 1120px) 510px, (min-width: 1024px) calc(50vw - 50px), calc(100vw - 60px)'
