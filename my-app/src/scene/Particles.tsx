import { useEffect, useRef } from 'react'
import { useTheme } from '../theme/context'

/* Floating particles over the roofs: dust motes catching the light by day,
   fireflies at dusk and night. A fixed handful, placed by hand so none sits
   on the sun's track or the chai. Only transform and opacity animate (CSS,
   index.css .scene-particles); they pause while the band is off screen,
   and with reduced motion they stay still where they are. */

// x, y in scene units; d: drift duration (s); o: delay (s).
const MOTES = [
  { x: 120, y: 384, d: 11, o: 0 },
  { x: 236, y: 348, d: 14, o: -3 },
  { x: 352, y: 404, d: 12, o: -7 },
  { x: 468, y: 357, d: 16, o: -2 },
  { x: 560, y: 429, d: 13, o: -9 },
  { x: 676, y: 330, d: 15, o: -5 },
  { x: 760, y: 393, d: 12, o: -1 },
  { x: 880, y: 357, d: 17, o: -11 },
  { x: 1060, y: 456, d: 14, o: -6 },
  { x: 1180, y: 429, d: 12, o: -4 },
  { x: 1300, y: 465, d: 15, o: -8 },
  { x: 1420, y: 411, d: 13, o: -10 },
  { x: 1520, y: 447, d: 16, o: -3 },
  { x: 60, y: 456, d: 14, o: -12 },
]

export function Particles() {
  const { night, palette } = useTheme()
  const ref = useRef<SVGSVGElement>(null)
  // Fireflies once the windows are lit (dusk and night); motes otherwise.
  const fireflies = night || palette.windowAlpha > 0.4

  useEffect(() => {
    const svg = ref.current
    if (!svg) return
    const io = new IntersectionObserver(([entry]) => {
      svg.dataset.paused = entry.isIntersecting ? 'false' : 'true'
    })
    io.observe(svg)
    return () => io.disconnect()
  }, [])

  return (
    <svg
      ref={ref}
      viewBox="0 0 1600 560"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      className="scene-particles pointer-events-none absolute inset-0 size-full"
      data-kind={fireflies ? 'fireflies' : 'motes'}
    >
      <defs>
        <radialGradient id="scene-firefly">
          <stop offset="0" style={{ stopColor: 'var(--scene-window)', stopOpacity: 1 }} />
          <stop offset="0.25" style={{ stopColor: 'var(--scene-window)', stopOpacity: 0.7 }} />
          <stop offset="1" style={{ stopColor: 'var(--scene-window)', stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id="scene-mote">
          <stop offset="0" style={{ stopColor: 'var(--scene-sun)', stopOpacity: 0.9 }} />
          <stop offset="1" style={{ stopColor: 'var(--scene-sun)', stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      {MOTES.map((m, i) => (
        <g key={i} transform={`translate(${m.x} ${m.y})`}>
          <circle
            className="scene-particle"
            r={fireflies ? 7 : 4}
            fill={fireflies ? 'url(#scene-firefly)' : 'url(#scene-mote)'}
            style={{ animationDuration: `${m.d}s`, animationDelay: `${m.o}s` }}
          />
        </g>
      ))}
    </svg>
  )
}
