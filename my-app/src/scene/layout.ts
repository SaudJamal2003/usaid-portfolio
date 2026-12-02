import { useEffect, useState, useSyncExternalStore, type RefObject } from 'react'

/* The scene is one 1600 x 560 frame drawn with "xMidYMax slice": it fills
   its band and crops whatever does not fit, mostly the sides.

   - Wide layout: every egg prop sits between x 240 and 1360, which stays in
     frame from 1024px desktops down to portrait tablets.
   - Compact layout (phones in portrait, where only about x 460 to 1140
     shows): a few prop groups move into view (index.css, same query), the
     kite drops below the header, and the cricket egg is left out.

   The query follows the band: below 1024px it is 36svh tall, so the frame
   shows at least x 240 to 1360 while width / height stays above 0.725. */
export const COMPACT_QUERY = '(max-width: 1023px) and (max-aspect-ratio: 725/1000)'

/** The kite's whole group moves by this much in the compact layout. */
export const KITE_COMPACT_SHIFT = { x: -360, y: 90 }

/** Height of the site header over the scene, in CSS px. */
export const HEADER_PX = 72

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
