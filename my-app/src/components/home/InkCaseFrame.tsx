import { useEffect, useRef, useState } from 'react'
import { jitter } from './inkPen'

/* Sketch mode's case study cards: the frame a hand-drawn hairline in the
   engraving's ink on the paper, its corners rounded as the default
   frame's, every side a little bowed and the pen running past where it
   started; drawn to the card's own size (measured), so the corners never
   stretch. The name chip outlined in ink, the tags filled with it, both
   in the sketch serif. In the sketch chunk only; the masonry itself is
   shared (shared/WorkMasonry.tsx). The case study pages use it for their
   image mounts and lightbox too, through ChromeContext's Ink. */

function wobblyRound(w: number, h: number, seed: number, R: number) {
  const j = (k: number, a = 0.9) => jitter(seed + k, a)
  const p = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`
  // Each side bows by up to a pixel and a bit at its middle.
  const side = (x0: number, y0: number, x1: number, y1: number, k: number) =>
    `Q${p((x0 + x1) / 2 + j(k, 1.2), (y0 + y1) / 2 + j(k + 1, 1.2))} ${p(x1, y1)}`
  const top = [R + j(2), j(3, 0.6)] as const
  return [
    `M${p(top[0], top[1])}`,
    side(top[0], top[1], w - R + j(4), j(5, 0.6), 6),
    `Q${p(w + j(8, 0.5), j(9, 0.5))} ${p(w + j(10, 0.6), R + j(11))}`,
    side(w + j(10, 0.6), R, w + j(12, 0.6), h - R + j(13), 14),
    `Q${p(w + j(16, 0.5), h + j(17, 0.5))} ${p(w - R + j(18), h + j(19, 0.6))}`,
    side(w - R, h, R + j(20), h + j(21, 0.6), 22),
    `Q${p(j(24, 0.5), h + j(25, 0.5))} ${p(j(26, 0.6), h - R + j(27))}`,
    side(j(26, 0.6), h - R, j(28, 0.6), R + j(29), 30),
    `Q${p(j(32, 0.5), j(33, 0.5))} ${p(top[0] + 1, top[1] + j(34, 0.4))}`,
    // The overshoot.
    `l${(4 + j(35, 1.5)).toFixed(2)} ${j(36, 0.5).toFixed(2)}`,
  ].join('')
}

export function InkCaseFrame({ seed, radius = 14 }: { seed: number; radius?: number }) {
  const box = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState<[number, number] | null>(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize((s) => (s && Math.abs(s[0] - width) < 0.5 && Math.abs(s[1] - height) < 0.5 ? s : [width, height]))
    })
    resize.observe(el)
    return () => resize.disconnect()
  }, [])
  return (
    <svg ref={box} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
      {size && size[0] > 0 && (
        <path d={wobblyRound(size[0], size[1], seed, radius)} fill="none" stroke="var(--ink-line)" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  )
}

/** A letter's ring, drawn in one stroke that doesn't quite close. */
export function InkCircle({ seed }: { seed: number }) {
  const j = (k: number, a: number) => jitter(seed + k, a)
  const r = 13
  const pts = Array.from({ length: 9 }, (_, i) => {
    const t = (i / 8) * Math.PI * 2 * 1.04 - 1.9
    const rr = r + j(i, 0.9)
    return [16 + Math.cos(t) * rr, 16 + Math.sin(t) * rr]
  })
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('')
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="pointer-events-none absolute inset-0 size-full overflow-visible">
      <path d={d} fill="none" stroke="var(--ink-line)" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
