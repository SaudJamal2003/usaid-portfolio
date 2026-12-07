import { useEffect, useRef, useState } from 'react'
import { useMode } from '../../mode/context'
import { useClientState } from '../../lib/hydration'
import { karachiHour, karachiTime } from '../dock/karachi'

/* The footer's window: the hero's seafront, framed, with Karachi's time.

   The pictures come from scripts/footer-scene.mjs, drawn from the hero's
   own scene code: a wide crop (10:3) from 640px up, a phone crop (3:2)
   below. Night, with stars, a crescent moon and the city's lit windows,
   from 19:00 to 06:00 in Karachi and always in dark mode; the dusk scene
   otherwise. Sketch mode draws the night in ink instead, an outline mask
   that only sketch.css names, so light and dark never fetch it and sketch
   never fetches the pixels.

   Nothing loads until the footer is within 600px of the screen. The box
   keeps its shape from the start (aspect ratio), so nothing moves when the
   pictures arrive, and the clock chip is out of the flow.

   Motion: a second picture holding only the cells that change a few steps
   later (stars that blink, the waves, the glints), faded in and out over
   the still. Not even fetched when motion is reduced. */

const BASE = '/home/footer'

function srcset(variant: string, crop: 'wide' | 'narrow', motion = false) {
  const widths = crop === 'wide' ? [800, 1200, 1600] : [800, 1200]
  return widths.map((w) => `${BASE}/${variant}-${crop}${motion ? '-motion' : ''}-${w}.webp ${w}w`).join(', ')
}

/** Sizes the window is shown at: the footer's column, at most 1200px. */
const SIZES = '(min-width: 1248px) 1200px, (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)'

const isNight = (hour: number) => hour >= 19 || hour < 6

function useKarachiClock(on: boolean) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    if (!on) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock starts on mount
    setNow(new Date())
    let interval = 0
    // On the minute, then every minute.
    const timeout = window.setTimeout(
      () => {
        setNow(new Date())
        interval = window.setInterval(() => setNow(new Date()), 60_000)
      },
      60_000 - (Date.now() % 60_000) + 50,
    )
    return () => {
      window.clearTimeout(timeout)
      window.clearInterval(interval)
    }
  }, [on])
  return now
}

function Picture({ variant, motion = false, className }: { variant: string; motion?: boolean; className: string }) {
  return (
    <picture>
      <source media="(min-width: 640px)" srcSet={srcset(variant, 'wide', motion)} sizes={SIZES} />
      <img
        src={`${BASE}/${variant}-narrow${motion ? '-motion' : ''}-800.webp`}
        srcSet={srcset(variant, 'narrow', motion)}
        sizes={SIZES}
        alt=""
        width={800}
        height={533}
        loading="lazy"
        decoding="async"
        className={className}
        style={{ imageRendering: 'pixelated' }}
      />
    </picture>
  )
}

export function FooterWindow() {
  const { mode } = useMode()
  const box = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const [reduced] = useClientState(true, () => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const now = useKarachiClock(near)
  // The chip's text waits for the browser: a pre-rendered page would carry
  // the build's time.
  const [client] = useClientState(false, () => true)
  const time = client ? karachiTime(now) : ''

  useEffect(() => {
    const el = box.current
    if (!el) return
    if (!('IntersectionObserver' in window)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- old browsers: load at once
      setNear(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true)
          io.disconnect()
        }
      },
      { rootMargin: '600px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const night = mode === 'dark' || isNight(karachiHour(now))
  const variant = night ? 'night' : 'day'
  const sketch = mode === 'sketch'

  return (
    <div
      ref={box}
      data-variant={near ? (sketch ? 'ink' : variant) : undefined}
      className={`footer-window relative isolate aspect-[3/2] w-full overflow-hidden rounded-[24px] bg-raised-strong sm:aspect-[10/3] sm:rounded-[28px] ${near ? 'is-near' : ''}`}
    >
      {near && !sketch && (
        <>
          <Picture variant={variant} className="absolute inset-0 size-full object-cover" />
          {!reduced && <Picture variant={variant} motion className="footer-motion absolute inset-0 size-full object-cover" />}
        </>
      )}
      <span
        aria-hidden="true"
        className="footer-clock absolute right-3 top-3 inline-flex h-8 min-w-[16.5ch] items-center justify-center rounded-full bg-surface px-3 font-display text-[14px] font-medium leading-5 tabular-nums text-ink shadow-[var(--shadow-soft)] sm:right-4 sm:top-4"
      >
        {time && `Karachi, ${time}`}
      </span>
    </div>
  )
}
