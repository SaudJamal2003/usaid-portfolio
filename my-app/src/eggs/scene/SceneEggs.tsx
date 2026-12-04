import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { contact, eggs as eggContent, filled } from '../../content/site'
import { addFrameTask } from '../../lib/frameLoop'
import { handleLinkClick, navigate } from '../../router'
import { useEggs } from '../context'
import type { EggId } from '../registry'
import { KITE_COMPACT_SHIFT, useCompact, useSceneFit } from '../../scene/layout'
import { useTheme } from '../../theme/context'
import type { LegacyWeather } from '../../scene/legacyWeather'

/* Eggs 5 to 11, set in the rooftop scene.

   Everything here lives on one svg with the scene's own frame (1600 x 560,
   xMidYMax slice), so each hit area sits exactly on its prop at any size.
   Props are animated through their ids in the layer files (#crows, #kite,
   #dish, #rickshaw...), via data attributes on the scene and CSS in
   index.css, so Usaid's Figma exports animate the same way if they keep the
   ids.

   Every egg is a focusable control with a label, reachable by Tab, and
   works with Enter or Space as well as the mouse or a finger. The text sits
   below the band now, so the whole band is open to them; on desktops the
   band shows y 112 down, so everything sits below y 130 (scene/layout.ts).
   Reduced motion changes state without animating. */

const W = 1600
const H = 560
/** Roof props' hit areas end here; the street (the rickshaw) is below. */
const ROOF = 450

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function useScene(ref: React.RefObject<SVGSVGElement | null>) {
  const set = (key: string, value: string | null) => {
    const scene = ref.current?.closest<HTMLElement>('.scene')
    if (!scene) return
    if (value === null) delete scene.dataset[key]
    else scene.dataset[key] = value
  }
  const setVar = (name: string, value: string) => ref.current?.closest<HTMLElement>('.scene')?.style.setProperty(name, value)
  return { set, setVar }
}

function toScene(svg: SVGSVGElement | null, clientX: number, clientY: number) {
  const ctm = svg?.getScreenCTM()
  if (!svg || !ctm) return null
  const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse())
  return { x: p.x, y: p.y }
}

type HotspotProps = {
  egg: EggId
  label: string
  x: number
  y: number
  w: number
  h: number
  onActivate?: (target: SVGGElement) => void
  onKeyDown?: (e: KeyboardEvent<SVGGElement>) => void
  onPointerDown?: (e: PointerEvent<SVGGElement>) => void
  role?: 'button' | 'slider'
  slider?: { now: number; text: string }
  /** Lowest edge the hit area may grow to: props on the roof stop at the
      roof line, so they never meet the street's rickshaw. */
  bottom?: number
  transform?: string
  children?: ReactNode
}

/* Every hit area is at least 44 x 44 CSS px at the size the scene is
   actually drawn: this is that minimum in scene units. */
const MinTarget = createContext(48)
const TARGET_PX = 44

function Hotspot({ egg, label, x, y, w, h, onActivate, onKeyDown, onPointerDown, role = 'button', slider, bottom = H, transform, children }: HotspotProps) {
  const min = useContext(MinTarget)
  // Grow around the centre, but never below `bottom`.
  const rw = Math.max(w, min)
  const rh = Math.max(h, min)
  const rx = x - (rw - w) / 2
  const ry = Math.min(bottom - rh, y - (rh - h) / 2)
  return (
    <g
      role={role}
      tabIndex={0}
      aria-label={label}
      data-egg={egg}
      className="egg-hotspot"
      style={transform ? { transform } : undefined}
      {...(slider && { 'aria-valuemin': 0, 'aria-valuemax': 360, 'aria-valuenow': Math.round(slider.now), 'aria-valuetext': slider.text })}
      onClick={(e) => onActivate?.(e.currentTarget)}
      onKeyDown={(e) => {
        onKeyDown?.(e)
        if (!e.defaultPrevented && (e.key === 'Enter' || e.key === ' ') && role === 'button') {
          e.preventDefault()
          onActivate?.(e.currentTarget)
        }
      }}
      onPointerDown={onPointerDown}
    >
      <rect x={rx} y={ry} width={rw} height={rh} fill="transparent" />
      {children}
    </g>
  )
}

/* ---------------------------------------------------------------- 5. Kite */

const KITE = { x: 902, y: 196, anchorX: 836, anchorY: 440 }
const RIVAL_START = { x: 1580, y: 210 }
const RIVAL_ANCHOR = { x: 1300, y: 456 }

type Rival = { state: 'away' | 'in' | 'cut'; x: number; y: number; opacity: number }

function KiteEgg({ svgRef }: { svgRef: React.RefObject<SVGSVGElement | null> }) {
  const { markFound } = useEggs()
  // On phones the whole kite group (layer and egg alike) sits lower and
  // further left, clear of the header; positions here stay in its own frame.
  const compact = useCompact()
  const shift = compact ? KITE_COMPACT_SHIFT : { x: 0, y: 0 }
  const shiftRef = useRef(shift)
  useLayoutEffect(() => {
    shiftRef.current = shift
  })
  const { set, setVar } = useScene(svgRef)
  const [kite, setKite] = useState({ dx: 0, dy: 0 })
  const [rival, setRival] = useState<Rival>({ state: 'away', ...RIVAL_START, opacity: 1 })
  const [boKata, setBoKata] = useState<{ x: number; y: number } | null>(null)
  const dragging = useRef(false)
  const kiteRef = useRef(kite)
  const rivalRef = useRef(rival)
  const hotspotRef = useRef<SVGGElement | null>(null)
  const checkCutRef = useRef<(k: { dx: number; dy: number }) => void>(() => {})
  useLayoutEffect(() => {
    kiteRef.current = kite
    rivalRef.current = rival
  })

  // The rival drifts in, and after a cut falls away, on the shared loop.
  useEffect(() => {
    const task = addFrameTask((_, dt) => {
      const r = rivalRef.current
      const s = dt / 1000
      // Functional updates: a cut made earlier in this same frame wins.
      if (r.state === 'in' && r.x > 1180) {
        const x = Math.max(1180, r.x - 60 * s)
        rivalRef.current = { ...r, x }
        setRival((c) => (c.state === 'in' ? { ...c, x } : c))
        // A kite already waiting where the rival arrives cuts it too
        // (Enter flies there before the rival is in).
        checkCutRef.current(kiteRef.current)
        return true
      }
      if (r.state === 'cut' && r.opacity > 0) {
        setRival((c) => (c.state === 'cut' ? { ...c, x: c.x + 50 * s, y: c.y + 70 * s, opacity: Math.max(0, c.opacity - 0.4 * s) } : c))
        return true
      }
      return false
    })
    if (rival.state !== 'away') task.wake()
    return () => task.remove()
  }, [rival.state])

  useEffect(() => {
    set('kite', kite.dx || kite.dy ? 'flying' : null)
    setVar('--kite-dx', `${kite.dx}px`)
    setVar('--kite-dy', `${kite.dy}px`)
  }, [kite]) // eslint-disable-line react-hooks/exhaustive-deps

  const summonRival = () => {
    if (rivalRef.current.state === 'away') {
      setRival({ state: 'in', ...RIVAL_START, opacity: 1, ...(reducedMotion() && { x: 1180 }) })
    }
  }

  const checkCut = (k: { dx: number; dy: number }) => {
    const r = rivalRef.current
    if (r.state !== 'in') return
    const kx = KITE.x + k.dx
    const ky = KITE.y + k.dy
    // Strings cross when the kites meet.
    if (Math.abs(kx - r.x) < 46 && Math.abs(ky - r.y) < 90) {
      const cut = reducedMotion() ? { ...r, state: 'cut' as const, opacity: 0 } : { ...r, state: 'cut' as const }
      rivalRef.current = cut
      setRival(cut)
      setBoKata({ x: (kx + r.x) / 2, y: Math.min(ky, r.y) - 40 })
      window.setTimeout(() => setBoKata(null), 2400)
      markFound('kite', hotspotRef.current)
    }
  }

  useLayoutEffect(() => {
    checkCutRef.current = checkCut
  })

  const moveTo = (dx: number, dy: number) => {
    // The kite stays in the sky right of the headline.
    // On phones it may not climb under the header.
    const next = { dx: Math.max(-40, Math.min(560, dx)), dy: Math.max(-50, Math.min(110, dy)) }
    setKite(next)
    checkCut(next)
  }

  const onPointerDown = (e: PointerEvent<SVGGElement>) => {
    hotspotRef.current = e.currentTarget
    dragging.current = true
    svgRef.current?.setPointerCapture(e.pointerId)
    summonRival()
  }

  // Stable listeners that call the latest moveTo through a ref.
  const moveRef = useRef(moveTo)
  useLayoutEffect(() => {
    moveRef.current = moveTo
  })
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const onMove = (e: globalThis.PointerEvent) => {
      if (!dragging.current) return
      const p = toScene(svg, e.clientX, e.clientY)
      if (p) moveRef.current(p.x - shiftRef.current.x - KITE.x, p.y - shiftRef.current.y - KITE.y)
    }
    const onUp = () => {
      dragging.current = false
    }
    svg.addEventListener('pointermove', onMove)
    svg.addEventListener('pointerup', onUp)
    svg.addEventListener('pointercancel', onUp)
    return () => {
      svg.removeEventListener('pointermove', onMove)
      svg.removeEventListener('pointerup', onUp)
      svg.removeEventListener('pointercancel', onUp)
    }
  }, [svgRef])

  // Keyboard: arrows steer, Enter flies straight at the other kite.
  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    hotspotRef.current = e.currentTarget
    const step = 24
    const k = kiteRef.current
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    if (moves[e.key]) {
      e.preventDefault()
      summonRival()
      moveTo(k.dx + moves[e.key][0], k.dy + moves[e.key][1])
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      summonRival()
      // Fly to where the rival will be, in a few steps on the shared loop.
      const target = { dx: 1180 - KITE.x, dy: RIVAL_START.y - KITE.y }
      if (reducedMotion()) {
        window.setTimeout(() => moveTo(target.dx, target.dy), 0)
        return
      }
      let t = 0
      const start = { ...kiteRef.current }
      const task = addFrameTask((_, dt) => {
        t = Math.min(1, t + dt / 1600)
        const ease = 1 - (1 - t) ** 3
        moveTo(start.dx + (target.dx - start.dx) * ease, start.dy + (target.dy - start.dy) * ease)
        if (t >= 1) task.remove()
        return t < 1
      })
      task.wake()
    }
  }

  const kx = KITE.x + kite.dx
  const ky = KITE.y + kite.dy

  return (
    <g className="egg-kite-frame">
      {/* The string, redrawn from the moving kite to its rooftop anchor. */}
      {(kite.dx !== 0 || kite.dy !== 0) && (
        <path
          d={`M${kx} ${ky + 36} C${kx - 20} ${ky + 140}, ${KITE.anchorX + 30} ${KITE.anchorY - 140}, ${KITE.anchorX} ${KITE.anchorY}`}
          fill="none"
          stroke="var(--k-wire)"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.8"
        />
      )}

      {rival.state !== 'away' && rival.opacity > 0 && (
        <g opacity={rival.opacity} aria-hidden="true">
          {rival.state === 'in' && (
            <path
              d={`M${rival.x} ${rival.y + 36} C${rival.x - 10} ${rival.y + 150}, ${RIVAL_ANCHOR.x + 40} ${RIVAL_ANCHOR.y - 120}, ${RIVAL_ANCHOR.x} ${RIVAL_ANCHOR.y}`}
              fill="none"
              stroke="var(--k-wire)"
              strokeWidth="2"
              opacity="0.7"
            />
          )}
          <path d={`M${rival.x} ${rival.y - 34}l24 32-24 36-24-36z`} style={{ fill: 'var(--info)' }} />
        </g>
      )}

      {boKata && (
        <text
          x={boKata.x}
          y={boKata.y}
          textAnchor="middle"
          className="font-hand egg-pop"
          style={{ fill: 'var(--sky-ink)', fontSize: 40, fontWeight: 600 }}
          aria-hidden="true"
        >
          Bo kata!
        </text>
      )}

      <Hotspot
        egg="kite"
        label="Fly the kite. Drag it, steer with the arrow keys, or press Enter to cut the other kite's string"
        x={kx - 34}
        y={ky - 40}
        w={68}
        h={96}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        role="button"
      />
    </g>
  )
}

/* ---------------------------------------------------------------- 6. Chai */

function ChaiEgg() {
  const { markFound, toast } = useEggs()
  const [pours, setPours] = useState(0)
  const cups = filled(eggContent.chaiCups)
  return (
    <g>
      {pours > 0 && (
        // Steam, in marker strokes; the key restarts it on every pour.
        <g key={pours} aria-hidden="true" className="egg-steam" stroke="var(--sky-ink)" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.7">
          <path d="M974 414c-6-8 6-14 0-22s6-14 0-22" />
          <path d="M984 412c-6-8 6-14 0-22s6-14 0-22" />
          <path d="M994 414c-6-8 6-14 0-22" />
        </g>
      )}
      <Hotspot
        egg="chai"
        bottom={ROOF}
        label="Pour chai"
        x={952}
        y={408}
        w={56}
        h={44}
        onActivate={(el) => {
          setPours((n) => n + 1)
          markFound('chai', el)
          if (cups) toast(`${cups} cups of chai behind this portfolio`)
        }}
      />
    </g>
  )
}

/* -------------------------------------------------------------- 7. Crows */

function CrowsEgg({ svgRef }: { svgRef: React.RefObject<SVGSVGElement | null> }) {
  const { markFound } = useEggs()
  const { set } = useScene(svgRef)
  const [away, setAway] = useState(false)
  useEffect(() => {
    set('crows', away ? 'away' : null)
    if (!away) return
    const back = window.setTimeout(() => setAway(false), 20000)
    return () => window.clearTimeout(back)
  }, [away]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Hotspot
      egg="crows"
        bottom={ROOF}
      label={away ? 'The crows have flown off. They come back in a moment' : 'Scatter the crows'}
      x={800}
      y={398}
      w={120}
      h={46}
      onActivate={(el) => {
        if (away) return
        setAway(true)
        markFound('crows', el)
      }}
    />
  )
}

/* ------------------------------------------------------ 8. Load shedding */

function LoadSheddingEgg() {
  const { markFound, toast } = useEggs()
  const [dark, setDark] = useState(false)
  return (
    // Moves with the stair door in the compact layout (index.css).
    <g className="egg-stair-door">
      <Hotspot
        egg="load-shedding"
        bottom={ROOF}
        label="Flip the light switch"
        x={419}
        y={405}
        w={48}
        h={48}
        onActivate={(el) => {
          if (dark) return
          setDark(true)
          markFound('load-shedding', el)
          window.setTimeout(() => {
            setDark(false)
            // TODO(usaid): a soft UPS beep here, once the sound toggle ships.
            toast('UPS on. Back to work.')
          }, 2000)
        }}
      />
      {dark &&
        createPortal(
          <div aria-hidden="true" className="egg-blackout fixed inset-0 z-[var(--z-overlay)] bg-[var(--weather-storm)]" />,
          document.body,
        )}
    </g>
  )
}

/* ---------------------------------------------------- 9. Rooftop cricket */

function CricketEgg() {
  const { markFound } = useEggs()
  const [hit, setHit] = useState(0)
  // Phones: no room for the bat beside the door without crowding, so this
  // egg is left out there (and out of the count, EggsProvider).
  if (useCompact()) return null
  return (
    <g>
      {hit > 0 && (
        <circle key={hit} className="egg-six" cx={346} cy={404} r={7} style={{ fill: 'var(--weather-flash)' }} aria-hidden="true" />
      )}
      <Hotspot
        egg="cricket"
        bottom={ROOF}
        label="Swing the cricket bat"
        x={324}
        y={388}
        w={44}
        h={68}
        onActivate={(el) => {
          setHit((n) => n + 1)
          markFound('cricket', el)
        }}
      />
      {hit > 0 && (
        // The scoreboard, on the roof below the headline: x 262 stays in
        // frame down to 1024px wide (the scene crops its edges).
        <g className="egg-pop">
          <rect x={262} y={468} width={238} height={74} rx={12} style={{ fill: 'var(--surface)' }} />
          <text x={280} y={505} style={{ fill: 'var(--ink)', fontSize: 30, fontFamily: 'var(--font-display)' }}>
            150/0
          </text>
          <a
            href="/work/cric-pr"
            onClick={(e) => handleLinkClick(e as unknown as React.MouseEvent<HTMLElement>, '/work/cric-pr')}
            aria-label="Six. Open the CricPR case study"
          >
            <text x={280} y={530} style={{ fill: 'var(--accent-text)', fontSize: 17, textDecoration: 'underline' }}>
              CricPR case study
            </text>
          </a>
        </g>
      )}
    </g>
  )
}

/* ------------------------------------------------------ 10. Tune the dish */

const CHANNELS = ['var(--accent)', 'var(--info)', 'var(--positive)', 'var(--weather-fairy-warm)']

function DishEgg({ svgRef }: { svgRef: React.RefObject<SVGSVGElement | null> }) {
  const { markFound } = useEggs()
  const { setVar } = useScene(svgRef)
  const [angle, setAngle] = useState(0)
  const dragging = useRef<{ x: number; angle: number } | null>(null)
  const hotspot = useRef<SVGGElement | null>(null)
  const channel = Math.floor((((angle % 360) + 360) % 360) / 30) % CHANNELS.length

  useEffect(() => {
    setVar('--dish-rot', `${angle}deg`)
    if (angle !== 0) markFound('dish', hotspot.current)
  }, [angle]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const onMove = (e: globalThis.PointerEvent) => {
      if (!dragging.current) return
      const p = toScene(svg, e.clientX, 0)
      if (p) setAngle(Math.round(dragging.current.angle + (p.x - dragging.current.x) * 0.6))
    }
    const onUp = () => {
      dragging.current = null
    }
    svg.addEventListener('pointermove', onMove)
    svg.addEventListener('pointerup', onUp)
    return () => {
      svg.removeEventListener('pointermove', onMove)
      svg.removeEventListener('pointerup', onUp)
    }
  }, [svgRef])

  return (
    <g>
      {angle !== 0 && (
        // TODO(usaid): stills of your motion work, one per channel. Until
        // then the TV shows plain colour channels, not invented work.
        <rect x={760} y={411} width={36} height={24} rx={1} style={{ fill: CHANNELS[channel] }} aria-hidden="true" />
      )}
      <Hotspot
        egg="dish"
        bottom={ROOF}
        label="Tune the satellite dish. Drag it or use the arrow keys"
        role="slider"
        slider={{ now: ((angle % 360) + 360) % 360, text: `Channel ${channel + 1}` }}
        x={626}
        y={384}
        w={78}
        h={58}
        onPointerDown={(e) => {
          hotspot.current = e.currentTarget
          const p = toScene(svgRef.current, e.clientX, 0)
          if (p) dragging.current = { x: p.x, angle }
          svgRef.current?.setPointerCapture(e.pointerId)
        }}
        onKeyDown={(e) => {
          hotspot.current = e.currentTarget
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault()
            setAngle((a) => a + 30)
          }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault()
            setAngle((a) => a - 30)
          }
        }}
      />
    </g>
  )
}

/* ---------------------------------------------------------- 11. Rickshaw */

function RickshawEgg({ svgRef }: { svgRef: React.RefObject<SVGSVGElement | null> }) {
  const { markFound } = useEggs()
  const { set } = useScene(svgRef)
  const [parked, setParked] = useState(false)
  useEffect(() => set('rickshaw', parked ? 'parked' : null), [parked]) // eslint-disable-line react-hooks/exhaustive-deps
  const resume = filled(contact.resumeUrl)

  return (
    <g className="egg-rickshaw egg-rickshaw-lane">
      {/* Truck-art lettering on the back, driving with the rickshaw. */}
      <g aria-hidden="true" className="egg-rickshaw-sign" opacity={parked ? 1 : 0}>
        <text x={1292} y={496} textAnchor="middle" className="font-hand" style={{ fill: 'var(--weather-fairy-warm)', fontSize: 22, fontWeight: 700 }}>
          Hire Usaid
        </text>
        {[1252, 1264, 1276, 1288, 1300, 1312, 1324].map((x) => (
          <circle key={x} cx={x} cy={502} r={1.6} style={{ fill: 'var(--weather-fairy-accent)' }} />
        ))}
      </g>
      <Hotspot
        egg="rickshaw"
        label={parked ? (resume ? 'Hire Usaid: open the resume' : 'Hire Usaid: get in touch') : 'Call the rickshaw'}
        x={1232}
        y={444}
        w={120}
        h={80}
        onActivate={(el) => {
          if (!parked) {
            setParked(true)
            markFound('rickshaw', el)
            return
          }
          if (resume) window.open(resume, '_blank', 'noopener')
          else navigate('#contact')
        }}
      />
    </g>
  )
}

/* --------------------------------------------------------- 15. The stars */

/* Seven stars that branch like a decision: one choice, then two, then four.
   More options, longer to decide: Hick's law. Local units, origin top left. */
const CONSTELLATION = [
  { x: 0, y: 56 },
  { x: 36, y: 28 },
  { x: 36, y: 84 },
  { x: 76, y: 12 },
  { x: 76, y: 44 },
  { x: 76, y: 68 },
  { x: 76, y: 100 },
]
const LINKS: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [1, 4],
  [2, 5],
  [2, 6],
]

/* Where it sits (hit area 96 x 112). Wide: the open sky over the left
   roofs, above the minaret's tip and the water tank, clear of the sun's
   track (x 1000 and up). Compact: between the moon's night positions
   (x 606 to 829 and 951 to 1174), above the roof props' hit areas. */
const STARS_AT = { wide: { x: 280, y: 150 }, compact: { x: 842, y: 170 } }

function StarsEgg() {
  const { markFound } = useEggs()
  const { night } = useTheme()
  const weather = useTheme().weather as LegacyWeather
  const compact = useCompact()
  const [shown, setShown] = useState(false)
  const line = filled(eggContent.hicksLawLine)
  // Only on a night with stars out.
  if (!night || (weather !== 'starry' && weather !== 'chaand-raat')) return null
  const { x, y } = compact ? STARS_AT.compact : STARS_AT.wide
  const reveal = (el: Element | null) => {
    setShown(true)
    markFound('stars', el)
  }

  return (
    <g
      transform={`translate(${x} ${y})`}
      onPointerEnter={(e) => reveal(e.currentTarget)}
      onPointerLeave={() => setShown(false)}
      onFocus={(e) => reveal(e.currentTarget)}
      onBlur={() => setShown(false)}
    >
      {shown && (
        <g aria-hidden="true" className="egg-constellation" fill="none" stroke="var(--k-stars)" strokeWidth="1.5" strokeLinecap="round" opacity="0.85">
          {LINKS.map(([a, b]) => (
            <path key={`${a}-${b}`} d={`M${CONSTELLATION[a].x} ${CONSTELLATION[a].y}L${CONSTELLATION[b].x} ${CONSTELLATION[b].y}`} pathLength={1} />
          ))}
        </g>
      )}
      {CONSTELLATION.map((star, i) => (
        <circle key={i} cx={star.x} cy={star.y} r={i === 0 ? 3.2 : 2.4} style={{ fill: 'var(--k-stars)' }} aria-hidden="true" />
      ))}
      {shown && (
        <g aria-hidden="true" className="egg-pop font-hand" style={{ fill: 'var(--k-stars)', fontWeight: 600 }}>
          <text x={-6} y={128} style={{ fontSize: 24 }}>
            Hick’s law
          </text>
          {line && (
            // TODO(usaid) until the line is written: nothing is shown.
            <text x={-6} y={152} style={{ fontSize: 19 }}>
              {line}
            </text>
          )}
        </g>
      )}
      <Hotspot
        egg="stars"
        label={shown ? `The stars spell out Hick’s law${line ? `: ${line}` : ''}` : 'Read the stars'}
        x={-10}
        y={0}
        w={96}
        h={112}
        onActivate={(el) => (shown ? setShown(false) : reveal(el))}
      />
    </g>
  )
}

/* ------------------------------------------------------------------ all */

export function SceneEggs() {
  const svgRef = useRef<SVGSVGElement>(null)
  const { scale } = useSceneFit(svgRef)
  return (
    <MinTarget.Provider value={TARGET_PX / scale}>
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax slice"
      aria-label="Rooftop"
      className="egg-layer pointer-events-none absolute inset-0 size-full touch-none"
    >
      <StarsEgg />
      <KiteEgg svgRef={svgRef} />
      <ChaiEgg />
      <CrowsEgg svgRef={svgRef} />
      <LoadSheddingEgg />
      <CricketEgg />
      <DishEgg svgRef={svgRef} />
      <RickshawEgg svgRef={svgRef} />
    </svg>
    </MinTarget.Provider>
  )
}
