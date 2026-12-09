import { useEffect, useRef } from 'react'
import { onScrollFrame } from '../../lib/scrollEffects'

/* A case study page's progress: a 2px accent line along the top of the
   screen, as long as the page has been scrolled. Decorative; not shown with
   reduced motion (index.css, .reading-progress). */
export function ReadingProgress() {
  const bar = useRef<HTMLDivElement>(null)
  useEffect(
    () =>
      onScrollFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight
        if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`
      }),
    [],
  )
  return <div ref={bar} aria-hidden="true" className="reading-progress" />
}
