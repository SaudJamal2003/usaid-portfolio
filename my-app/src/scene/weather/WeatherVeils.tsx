import { useEffect, useRef } from 'react'
import { useTheme } from '../../theme/context'

/* The weather's tints over the whole scene. Their opacities are the same
   numbers src/theme/weather.ts gives the contrast maths, measured from the
   top of the band to the rooftop line (77% down the band):

   - monsoon: an overcast veil, 30%
   - heatwave: a warm haze, 10% over the sky, 20% at the roofs, plus a
     shimmer on the Clifton skyline only
   - fog: ground fog, 6% over the sky, thickening to 60% along the roofs
   - storm: a dark veil, 40%

   The heat shimmer is an SVG turbulence filter whose seed steps at about 12
   frames a second while the scene is on screen; with reduced motion it
   holds one still frame. */

const ROOF_LINE = 77 // % down the band

/* Both veils are even across the headline's sky (down to 92% of the way to
   the rooftop line) and only thicken below it, so the text sits on one
   uniform tone the ink picker can always beat. */
const FOG_MASK = `linear-gradient(to bottom,
  rgb(0 0 0 / 0.06) 0%,
  rgb(0 0 0 / 0.06) ${0.92 * ROOF_LINE}%,
  rgb(0 0 0 / 0.2) ${0.96 * ROOF_LINE}%,
  rgb(0 0 0 / 0.6) ${ROOF_LINE}%,
  rgb(0 0 0 / 0.6) 100%)`

const HAZE_MASK = `linear-gradient(to bottom, rgb(0 0 0 / 0.1) 0%, rgb(0 0 0 / 0.1) ${0.92 * ROOF_LINE}%, rgb(0 0 0 / 0.2) ${ROOF_LINE}%, rgb(0 0 0 / 0.2) 100%)`

function HeatShimmer() {
  const turbulence = useRef<SVGFETurbulenceElement>(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let seed = 1
    let raf = 0
    let last = 0
    const host = turbulence.current?.closest('.scene') ?? null
    let onScreen = true
    const observer = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting
      if (onScreen && !raf) raf = requestAnimationFrame(step)
    })
    if (host) observer.observe(host)
    const step = (now: number) => {
      if (now - last > 80) {
        seed = (seed % 60) + 1
        turbulence.current?.setAttribute('seed', String(seed))
        last = now
      }
      raf = onScreen && document.visibilityState === 'visible' ? requestAnimationFrame(step) : 0
    }
    raf = requestAnimationFrame(step)
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !raf) raf = requestAnimationFrame(step)
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <svg aria-hidden="true" className="absolute size-0">
      <filter id="heat-shimmer" x="0" y="0" width="100%" height="100%">
        <feTurbulence ref={turbulence} type="fractalNoise" baseFrequency="0.012 0.09" numOctaves="1" seed="1" />
        <feDisplacementMap in="SourceGraphic" scale="5" />
      </filter>
    </svg>
  )
}

export function WeatherVeils() {
  const { weather } = useTheme()

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {weather === 'monsoon' && <div className="absolute inset-0 bg-[var(--weather-overcast)] opacity-30" />}
      {weather === 'storm' && <div className="absolute inset-0 bg-[var(--weather-storm)] opacity-40" />}
      {weather === 'fog' && (
        <div className="absolute inset-0 bg-[var(--weather-fog-solid)]" style={{ maskImage: FOG_MASK, WebkitMaskImage: FOG_MASK }} />
      )}
      {weather === 'heatwave' && (
        <>
          <div className="absolute inset-0 bg-[var(--weather-haze)]" style={{ maskImage: HAZE_MASK, WebkitMaskImage: HAZE_MASK }} />
          <HeatShimmer />
        </>
      )}
    </div>
  )
}
