import { lazy, Suspense, useEffect, useState } from 'react'

/* Mounts the cursor (Cursor.tsx) once, after the page has loaded and only
   where there is a mouse; touch never fetches or runs it. */

const Cursor = lazy(() => import('./Cursor'))

export function CursorSlot() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const start = () => setReady(true)
    if (document.readyState === 'complete') start()
    else {
      window.addEventListener('load', start, { once: true })
      return () => window.removeEventListener('load', start)
    }
  }, [])
  return ready ? (
    <Suspense fallback={null}>
      <Cursor />
    </Suspense>
  ) : null
}
