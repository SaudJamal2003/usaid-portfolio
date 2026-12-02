import { useEffect, useState, useSyncExternalStore } from 'react'

/* The hero's rotating word. It runs through the list once and comes to rest
   on the first word again: three changes 1.6s apart is 4.8s of motion, under
   the 5s after which WCAG 2.2.2 would require a pause control for content
   that starts moving on its own. Reduced motion never rotates. */
const STEP_MS = 1600
const START_DELAY_MS = 1200

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function subscribeToMotionPreference(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeToMotionPreference,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  )
}

/** Index of the word showing now: one pass through `count`, then back to 0. */
export function useWordRotation(count: number) {
  const reduced = usePrefersReducedMotion()
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (reduced || count < 2 || step >= count) return
    const timer = window.setTimeout(() => setStep((s) => s + 1), step === 0 ? START_DELAY_MS : STEP_MS)
    return () => window.clearTimeout(timer)
  }, [reduced, count, step])

  return reduced ? 0 : step % count
}
