/* The two small scroll effects. Transform and opacity only, none with
   reduced motion, and nothing is ever hidden until this script has run. */

import { addFrameTask } from './frameLoop'

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Calls `update` now, and once in the next frame after any scroll or
    resize, on the shared loop. Returns the stop. Never with reduced motion. */
export function onScrollFrame(update: () => void) {
  if (reducedMotion()) return () => {}
  const task = addFrameTask(() => {
    update()
    return false
  })
  const wake = () => void task.wake()
  window.addEventListener('scroll', wake, { passive: true })
  window.addEventListener('resize', wake, { passive: true })
  wake()
  return () => {
    task.remove()
    window.removeEventListener('scroll', wake)
    window.removeEventListener('resize', wake)
  }
}

/* Headings and work cards that start below the screen fade in and rise
   12px as they arrive, once each, a row 60ms apart. What is already on
   screen (or above it) is left alone, so nothing visible ever blinks. */
const REVEAL = 'main h2:not(.sr-only), main li[data-project]'
const RISE_MS = 400
const STAGGER_MS = 60
/** How long to look for a page's content arriving late (lazy routes). */
const LATE_MS = 3000

const seen = new WeakSet<Element>()

export function revealOnScroll() {
  const root = document.getElementById('root')
  if (!root || reducedMotion() || !('IntersectionObserver' in window)) return () => {}

  const waiting = new Set<HTMLElement>()
  const io = new IntersectionObserver((entries) => {
    let order = 0
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const el = entry.target as HTMLElement
      io.unobserve(el)
      waiting.delete(el)
      delete el.dataset.reveal
      el.animate?.(
        [
          { opacity: 0, translate: '0 12px' },
          { opacity: 1, translate: '0 0' },
        ],
        { duration: RISE_MS, delay: order++ * STAGGER_MS, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' },
      )
    }
  })

  const scan = () => {
    for (const el of root.querySelectorAll<HTMLElement>(REVEAL)) {
      if (seen.has(el) || !el.getClientRects().length) continue
      seen.add(el)
      if (el.getBoundingClientRect().top < window.innerHeight) continue
      el.dataset.reveal = 'wait'
      waiting.add(el)
      io.observe(el)
    }
  }
  scan()
  const late = new MutationObserver(scan)
  late.observe(root, { childList: true, subtree: true })
  const timer = window.setTimeout(() => late.disconnect(), LATE_MS)

  return () => {
    window.clearTimeout(timer)
    late.disconnect()
    io.disconnect()
    // Whatever is still waiting shows, and may be looked at again.
    for (const el of waiting) {
      delete el.dataset.reveal
      seen.delete(el)
    }
  }
}
