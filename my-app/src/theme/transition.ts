import { flushSync } from 'react-dom'

/* Scene changes (the weather, the style) cross-fade the scene band over
   1.2s instead of snapping.

   With the View Transitions API, the band carries view-transition-name
   "scene" (index.css), so the browser fades its old snapshot into the new
   one by opacity alone. The rest of the page switches in the same frame:
   text and the ground behind it change together, so no frame ever shows
   text in a half-way blend of two themes.

   Without the API, a copy of the band is laid over it and faded out.
   Reduced motion, or no band on the page: the change is instant. */

const DURATION = 1200
const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)' // --ease-scrub

export function crossFadeScene(update: () => void) {
  const scene = document.querySelector<HTMLElement>('.scene')
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!scene || reduced) {
    update()
    return
  }

  if (typeof document.startViewTransition === 'function') {
    document.startViewTransition(() => flushSync(update))
    return
  }

  const ghost = scene.cloneNode(true) as HTMLElement
  ghost.setAttribute('aria-hidden', 'true')
  ghost.inert = true
  ghost.style.pointerEvents = 'none'
  ghost.style.viewTransitionName = 'none'
  scene.after(ghost)
  flushSync(update)
  ghost
    .animate([{ opacity: 1 }, { opacity: 0 }], { duration: DURATION, easing: EASE })
    .finished.finally(() => ghost.remove())
}
