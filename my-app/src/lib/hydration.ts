import { useLayoutEffect, useState, type Dispatch, type SetStateAction } from 'react'

/* Pre-rendered pages are hydrated, not re-rendered (main.tsx): React keeps
   the server's DOM, so the page's first paint is its real paint and the
   largest element is not painted a second time once scripts run.

   Hydration only works if the first client render matches the server's.
   Anything that depends on the browser (saved choices, the system theme,
   touch, the clock) must render the server's value first and switch to the
   real one straight after, before the browser paints. useClientState does
   that. Components that mount later (after a client-side navigation, or on
   pages that were not pre-rendered) read the real value at once. */

let hydrating = false

/** Set by main.tsx around hydrateRoot. */
export function setHydrating(on: boolean) {
  hydrating = on
}

export function isHydrating() {
  return hydrating
}

export function useClientState<T>(server: T, client: () => T): [T, Dispatch<SetStateAction<T>>] {
  // On the server, and while hydrating, render the server's value.
  const [ssr] = useState(() => isHydrating() || typeof window === 'undefined')
  const [value, setValue] = useState<T>(() => (ssr ? server : client()))
  useLayoutEffect(() => {
    // Deliberate: one correction straight after hydration, before paint.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (ssr) setValue(client())
    // Once, after hydration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return [value, setValue]
}
