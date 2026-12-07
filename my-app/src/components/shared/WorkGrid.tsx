import { useEffect, useRef, type ReactNode } from 'react'

/* The work grid's wrapper, on the home page and on /work: its cards are the
   page, and this adds the bend over them (workBend/bendEffect.ts) once the
   page has loaded, is idle and the grid is within a screen of view. Not
   with ?bend=off, reduced motion or Save-Data. */

function wanted() {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
  return (
    !/[?&]bend=off\b/.test(location.search) &&
    !connection?.saveData &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function WorkGrid({ className = '', children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !wanted()) return
    let stop: (() => void) | undefined
    let gone = false
    let timer = 0
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        near.disconnect()
        import('./workBend/bendEffect').then(
          (m) => {
            if (!gone) stop = m.startBend(el)
          },
          () => undefined,
        )
      },
      { rootMargin: '100% 0px' },
    )
    const idle = () => {
      const start = () => !gone && near.observe(el)
      if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 2000 })
      else timer = setTimeout(start, 200)
    }
    if (document.readyState === 'complete') idle()
    else window.addEventListener('load', idle, { once: true })
    return () => {
      gone = true
      clearTimeout(timer)
      window.removeEventListener('load', idle)
      near.disconnect()
      stop?.()
    }
  }, [])
  return (
    <div ref={ref} className={`work-fx ${className}`}>
      {children}
    </div>
  )
}
