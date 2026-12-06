import { createContext, useCallback, useMemo, useState } from 'react'
import { below, type Clearance } from './clearance'

/* Touch screens: every egg's hit area is at least 44 by 44 CSS px.

   Each EggButton with a rectangle registers it here. On a coarse pointer
   the rectangles grow about their centres to the minimum, move down out
   from under the header bar, and where two grown areas would overlap they
   are split halfway across the gap between the original areas (each then
   grows away from the other to keep its size), so a tap lands on the egg
   nearest to it. Mice keep the drawn areas. */

export type Rect = [number, number, number, number]

type Box = { l: number; t: number; r: number; b: number }

export type TouchHits = {
  register: (id: string, rect: Rect | null) => void
  grown: ReadonlyMap<string, Rect>
}

export const TouchHitsContext = createContext<TouchHits | null>(null)

const box = ([x, y, w, h]: Rect): Box => ({ l: x, t: y, r: x + w, b: y + h })
const overlap = (a: Box, b: Box) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b

export function growHits(rects: ReadonlyMap<string, Rect>, min: number, clear: Clearance) {
  const ids = [...rects.keys()]
  const original = new Map(ids.map((id) => [id, box(rects.get(id)!)]))
  const out = new Map<string, Box>()
  for (const id of ids) {
    const o = original.get(id)!
    const cx = (o.l + o.r) / 2
    const cy = (o.t + o.b) / 2
    const w = Math.max(o.r - o.l, min)
    const h = Math.max(o.b - o.t, min)
    const g = { l: cx - w / 2, t: cy - h / 2, r: cx + w / 2, b: cy + h / 2 }
    const down = below(clear, g.l, g.r, g.t)
    out.set(id, { ...g, t: g.t + down, b: g.b + down })
  }
  // Two passes that split and regrow, then one that only splits, so no
  // two areas overlap in the end.
  for (const regrow of [true, true, false]) {
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = out.get(ids[i])!
        const b = out.get(ids[j])!
        if (!overlap(a, b)) continue
        const oa = original.get(ids[i])!
        const ob = original.get(ids[j])!
        const gapX = Math.max(ob.l - oa.r, oa.l - ob.r)
        const gapY = Math.max(ob.t - oa.b, oa.t - ob.b)
        // The drawn areas overlap already: leave them.
        if (gapX < 0 && gapY < 0) continue
        if (gapX >= gapY) {
          const [left, right, ol, or] = oa.r <= ob.l ? [a, b, oa, ob] : [b, a, ob, oa]
          const mid = (ol.r + or.l) / 2
          left.r = Math.min(left.r, mid)
          right.l = Math.max(right.l, mid)
          // Squeezed: grow away from the neighbour instead.
          if (regrow) {
            left.l = Math.min(left.l, left.r - min)
            right.r = Math.max(right.r, right.l + min)
          }
        } else {
          const [top, bottom, ot, ob2] = oa.b <= ob.t ? [a, b, oa, ob] : [b, a, ob, oa]
          const mid = (ot.b + ob2.t) / 2
          top.b = Math.min(top.b, mid)
          bottom.t = Math.max(bottom.t, mid)
          if (regrow) {
            bottom.b = Math.max(bottom.b, bottom.t + min)
            // Upward only as far as the header bar allows.
            top.t = Math.min(top.t, top.b - min)
            top.t += below(clear, top.l, top.r, top.t)
          }
        }
      }
    }
  }
  return new Map([...out].map(([id, g]) => [id, [g.l, g.t, g.r - g.l, g.b - g.t] as Rect]))
}

/** 44 CSS px and a little air, in scene px; 0 (off) for mice. */
export function useTouchHits(coarse: boolean, clear: Clearance): TouchHits {
  const [rects, setRects] = useState<ReadonlyMap<string, Rect>>(new Map())
  const register = useCallback((id: string, rect: Rect | null) => {
    setRects((m) => {
      const current = m.get(id)
      if (rect ? current?.every((v, k) => v === rect[k]) : !current) return m
      const next = new Map(m)
      if (rect) next.set(id, rect)
      else next.delete(id)
      return next
    })
  }, [])
  const min = coarse && clear.scale ? 46 / clear.scale : 0
  const grown = useMemo(() => (min ? growHits(rects, min, clear) : new Map<string, Rect>()), [rects, min, clear])
  return useMemo(() => ({ register, grown }), [register, grown])
}
