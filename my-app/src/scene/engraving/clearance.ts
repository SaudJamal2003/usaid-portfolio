import { createContext, useContext, useLayoutEffect, useState, type RefObject } from 'react'
import { SCENE_W } from './config'

/* Where the header bar sits over the engraving, in the engraving's own
   pixels, with the page at rest (scrolled to the top): it covers x0 to x1
   down to `top`. Nothing an egg draws, and no egg's hit area, may sit
   there: the eggs in the sky (the kites, the crows, the pole, the sun)
   move down out of it (`below`), at every screen size. Phones pan the
   band sideways under a bar as wide as the screen, so there the whole
   width counts.

   Measured from the live bar and frame, so it follows the bar's size,
   the band's height and the notch; again on every resize. */

export type Clearance = {
  top: number
  x0: number
  x1: number
  /** CSS px per scene px (0 until measured). */
  scale: number
}

/** Air between the bar and anything under it, in CSS pixels. */
const AIR = 10

const NONE: Clearance = { top: -Infinity, x0: 0, x1: 0, scale: 0 }

export const ClearanceContext = createContext<Clearance>(NONE)

export const useClearance = () => useContext(ClearanceContext)

/** How far down something spanning left to right (scene px), with its top
    at `top`, has to move to clear the bar. */
export function below(c: Clearance, left: number, right: number, top: number) {
  if (right < c.x0 || left > c.x1) return 0
  return Math.max(0, c.top - top)
}

export function useMeasuredClearance(frame: RefObject<HTMLElement | null>, panning: boolean) {
  const [clearance, setClearance] = useState<Clearance>(NONE)
  useLayoutEffect(() => {
    const el = frame.current
    const bar = document.querySelector<HTMLElement>('.site-header')
    if (!el || !bar) return
    const measure = () => {
      // The compact bar is narrower; only the bar at rest counts (a page
      // opened part-way down takes the whole width until it is back up).
      const compact = bar.dataset.compact !== undefined
      const box = el.getBoundingClientRect()
      const scale = box.width / SCENE_W
      if (!scale) return
      // The bar at rest: fixed, so its top never moves; the compact bar is
      // 8px shorter than the one the page opens with.
      const b = bar.getBoundingClientRect()
      const bottom = b.bottom + (compact ? 8 : 0) + AIR
      const frameTop = box.top + window.scrollY
      const next: Clearance = {
        top: (bottom - frameTop) / scale,
        x0: panning || compact ? -Infinity : (b.left - AIR - box.left) / scale,
        x1: panning || compact ? Infinity : (b.right + AIR - box.left) / scale,
        scale,
      }
      const same = (c: Clearance) => Math.abs(c.top - next.top) < 0.5 && Math.abs(c.x0 - next.x0) < 0.5 && Math.abs(c.x1 - next.x1) < 0.5 && Math.abs(c.scale - scale) < 0.001
      setClearance((c) => (compact && c !== NONE ? (Math.abs(c.scale - scale) < 0.001 ? c : { ...c, scale }) : same(c) ? c : next))
    }
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(el)
    resize.observe(bar)
    return () => resize.disconnect()
  }, [frame, panning])
  return clearance
}
