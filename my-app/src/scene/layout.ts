import { useEffect, useState, useSyncExternalStore, type RefObject } from 'react'

/* The scene is one 1600 x 560 frame drawn with "xMidYMax slice": it fills
   its band and crops whatever does not fit.

   The hero's band is 1600 x 448 in shape on desktops (at least 260px tall),
   so a desktop sees the whole width from y 112 down: everything that matters
   sits below y 130.
   - Compact layout (phones in portrait, where the band shows about x 345
     to 1255, full height): the PMT and its wires move into view (index.css,
     same query), and the cricket egg is left out. The kite is already in
     view. */
export const COMPACT_QUERY = '(max-width: 1023px) and (max-aspect-ratio: 725/1000)'

/** The kite's whole group moves by this much in the compact layout. */
export const KITE_COMPACT_SHIFT = { x: 0, y: 0 }

function subscribe(query: string) {
  return (onChange: () => void) => {
    const list = window.matchMedia(query)
    list.addEventListener('change', onChange)
    return () => list.removeEventListener('change', onChange)
  }
}

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    subscribe(query),
    () => window.matchMedia(query).matches,
    () => false,
  )
}

export const useCompact = () => useMediaQuery(COMPACT_QUERY)

export type SceneFit = {
  /** CSS px per scene unit. */
  scale: number
  /** The scene y at the top edge of the band (0 unless the band is so wide
      that the frame is cropped at the top). */
  top: number
}

/** How the frame is fitted into an element of the scene's size. */
export function useSceneFit(ref: RefObject<Element | null>): SceneFit {
  const [fit, setFit] = useState<SceneFit>({ scale: 1, top: 0 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const { width, height } = el.getBoundingClientRect()
      if (!width || !height) return
      const scale = Math.max(width / 1600, height / 560)
      const top = 560 - height / scale
      setFit((f) => (Math.abs(f.scale - scale) < 1e-4 && Math.abs(f.top - top) < 0.1 ? f : { scale, top }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return fit
}
