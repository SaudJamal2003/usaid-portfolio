import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react'
import { addFrameTask } from '../../lib/frameLoop'
import { experience, filled, proof, type ProofFigure } from '../../content/site'

const format = (n: number) => n.toLocaleString('en-US')

/* The hero's stats, as postage stamps, in the same column as the hero's
   text. Only real figures: the two QuickPass numbers Usaid gave and the
   companies counted from Experience. "Years designing" stays hidden until
   he gives the year he started (proof.designingSince). */

type Drawing = 'phone' | 'block' | 'building' | 'pencil'
type Stamp = ProofFigure & { drawing: Drawing }

function useStamps(): Stamp[] {
  const since = filled(proof.designingSince)
  const stamps: Stamp[] = [
    { ...proof.quickPassDownloads, drawing: 'phone' },
    { ...proof.quickPassSocieties, drawing: 'block' },
    { value: experience.length, label: experience.length === 1 ? 'company' : 'companies', drawing: 'building' },
  ]
  if (since) stamps.push({ value: new Date().getFullYear() - since, suffix: '+', label: 'years designing', drawing: 'pencil' })
  return stamps.filter((s) => s.value > 0)
}

/* ---- Scroll-in: the postmark presses on, the figure counts up --------
   Once per stamp, the first time it is well into view. A stamp already on
   screen when the page loads is left as rendered (postmark on, final
   figure), and so is every stamp under reduced motion. The press is a CSS
   keyframe on transform and opacity (index.css, stamp-press); the count
   runs on the shared frame loop and stops when the last figure lands. The
   page's HTML always carries the final figure; screen readers read the
   sr-only copy, never the moving one. */
const COUNT_MS = 1100
const STAGGER_MS = 140

type Count = { el: HTMLElement; value: number; suffix: string; start: number }

function useStampPress(list: RefObject<HTMLUListElement | null>) {
  useEffect(() => {
    const root = list.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const stamps = [...root.querySelectorAll<HTMLElement>('[data-stamp]')]
    const figure = (stamp: HTMLElement) => stamp.querySelector<HTMLElement>('[data-count]')
    const waiting = stamps.filter((stamp) => {
      const box = stamp.getBoundingClientRect()
      return !(box.top < window.innerHeight && box.bottom > 0)
    })
    if (waiting.length === 0) return

    const counts = new Set<Count>()
    const task = addFrameTask((now) => {
      for (const count of counts) {
        const p = Math.min(1, Math.max(0, (now - count.start) / COUNT_MS))
        const eased = 1 - Math.pow(1 - p, 3)
        count.el.textContent = format(Math.round(count.value * eased)) + count.suffix
        if (p >= 1) counts.delete(count)
      }
      return counts.size > 0
    })

    for (const stamp of waiting) {
      stamp.dataset.stamp = 'waiting'
      const el = figure(stamp)
      if (el) el.textContent = format(0) + (el.dataset.suffix ?? '')
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach((entry, k) => {
            const stamp = entry.target as HTMLElement
            io.unobserve(stamp)
            stamp.style.setProperty('--stamp-delay', `${k * STAGGER_MS}ms`)
            stamp.dataset.stamp = 'pressed'
            const el = figure(stamp)
            if (el) {
              counts.add({ el, value: Number(el.dataset.count), suffix: el.dataset.suffix ?? '', start: performance.now() + k * STAGGER_MS })
              task.wake()
            }
          })
      },
      { threshold: 0.6 },
    )
    waiting.forEach((stamp) => io.observe(stamp))
    return () => {
      io.disconnect()
      task.remove()
      for (const stamp of waiting) {
        stamp.dataset.stamp = 'still'
        const el = figure(stamp)
        if (el) el.textContent = format(Number(el.dataset.count)) + (el.dataset.suffix ?? '')
      }
    }
  }, [list])
}

/* ---- The stamp's paper: a perforated edge cut by an SVG mask ----------
   Holes every 12px along all four edges, half off the paper, so the edge
   scallops like a torn-off stamp. The SVG has no viewBox, so its units are
   CSS pixels and the holes keep their size whatever the stamp's size. */
const HOLE = { pitch: 12, r: 3.4 }

function StampPaper() {
  const id = useId().replace(/:/g, '')
  const hole = <circle cx={HOLE.pitch / 2} cy={HOLE.pitch / 2} r={HOLE.r} fill="black" />
  const edge = (key: string, x: string, y: string, w: string, h: string) => (
    <svg key={key} x={x} y={y} overflow="visible" aria-hidden="true">
      <rect x={-HOLE.pitch / 2} y={-HOLE.pitch / 2} width={w} height={h} fill={`url(#${id}-holes)`} />
    </svg>
  )
  return (
    <svg aria-hidden="true" className="stamp-paper absolute inset-0 size-full overflow-visible">
      <defs>
        <pattern id={`${id}-holes`} x={-HOLE.pitch / 2} y={-HOLE.pitch / 2} width={HOLE.pitch} height={HOLE.pitch} patternUnits="userSpaceOnUse">
          {hole}
        </pattern>
        <mask id={`${id}-cut`} maskUnits="userSpaceOnUse" x="-20" y="-20" width="2000" height="2000">
          <rect width="100%" height="100%" fill="white" />
          {edge('t', '0', '0', '4000', String(HOLE.pitch))}
          {edge('b', '0', '100%', '4000', String(HOLE.pitch))}
          {edge('l', '0', '0', String(HOLE.pitch), '4000')}
          {edge('r', '100%', '0', String(HOLE.pitch), '4000')}
        </mask>
      </defs>
      <rect width="100%" height="100%" mask={`url(#${id}-cut)`} className="stamp-fill" />
    </svg>
  )
}

/* ---- Small hatched ink drawings --------------------------------------- */

function Art({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 72 60" aria-hidden="true" className="stamp-art h-[64px] w-auto" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}

const hatch = (x0: number, x1: number, y0: number, y1: number, step = 2.6) =>
  Array.from({ length: Math.floor((y1 - y0) / step) + 1 }, (_, k) => `M${x0} ${y0 + k * step}H${x1}`).join('')

function StampDrawing({ kind }: { kind: Drawing }) {
  if (kind === 'phone') {
    return (
      <Art>
        <rect x="24" y="4" width="25" height="50" rx="5" strokeWidth="1.6" />
        <rect x="27.5" y="10" width="18" height="34" rx="1.5" strokeWidth="1" />
        <path d={hatch(28.5, 44.5, 12, 42)} strokeWidth="0.6" opacity="0.7" />
        <path d="M33 7.2h7M34 48.5h5" strokeWidth="1.2" />
        <path d="M51 14q6 6 0 12M55 10q10 10 0 20" strokeWidth="1" />
      </Art>
    )
  }
  if (kind === 'block') {
    const windows = [0, 1, 2, 3].flatMap((row) => [0, 1, 2].map((col) => `M${22 + col * 9} ${12 + row * 9}h5v5h-5Z`)).join('')
    return (
      <Art>
        <path d="M18 56V8h32v48M14 56h44M50 14h6v42" strokeWidth="1.6" />
        <path d={windows} strokeWidth="0.9" />
        <path d={hatch(51, 55, 16, 54, 2.2)} strokeWidth="0.6" />
        <path d="M30 56v-8h8v8M26 4h16v4" strokeWidth="1.2" />
      </Art>
    )
  }
  if (kind === 'pencil') {
    return (
      <Art>
        <path d="M14 46L46 14l8 8-32 32H14Z" strokeWidth="1.6" />
        <path d="M42 18l8 8M14 46l8 8" strokeWidth="1.1" />
        <path d="M20 44l24-24M24 48l24-24" strokeWidth="0.6" opacity="0.7" />
      </Art>
    )
  }
  // An office building: a pediment, columns, steps.
  const columns = [0, 1, 2, 3].map((k) => `M${20 + k * 10.5} 26V48M${23 + k * 10.5} 26V48`).join('')
  return (
    <Art>
      <path d="M12 22L36 8l24 14ZM14 22v4h44v-4M14 48h44v4H14ZM10 56h52" strokeWidth="1.6" />
      <path d={columns} strokeWidth="1" />
      <path d={hatch(24, 48, 13, 20, 2.2)} strokeWidth="0.6" opacity="0.8" />
    </Art>
  )
}

/* ---- The postmark ------------------------------------------------------ */

function Postmark() {
  const id = useId().replace(/:/g, '')
  const waves = [0, 1, 2, 3].map((k) => `M-58 ${-12 + k * 8}q6 -4 12 0t12 0t12 0t12 0`).join('')
  return (
    <svg viewBox="-70 -40 112 80" aria-hidden="true" className="stamp-postmark pointer-events-none absolute -right-4 -top-5 w-[92px] sm:-right-9 sm:-top-6 sm:w-[124px]" fill="none">
      <defs>
        <path id={`${id}-top`} d="M-21 0a21 21 0 0 1 42 0" />
        <path id={`${id}-bottom`} d="M-23.5 0a23.5 23.5 0 0 0 47 0" />
      </defs>
      <path d={waves} strokeWidth="1.3" strokeLinecap="round" />
      <circle r="30" strokeWidth="1.6" fill="none" />
      <circle r="17" strokeWidth="1" fill="none" />
      <text className="stamp-postmark-text">
        <textPath href={`#${id}-top`} startOffset="50%" textAnchor="middle">
          Karachi
        </textPath>
      </text>
      <text className="stamp-postmark-text">
        <textPath href={`#${id}-bottom`} startOffset="50%" textAnchor="middle">
          Pakistan
        </textPath>
      </text>
      <path d="M0 -7l2 4.6 5 .4-3.8 3.3 1.2 4.9L0 12.6l-4.4 2.6 1.2-4.9L-7 7l5-.4Z" transform="translate(0 -3.5) scale(0.9)" strokeWidth="1" />
    </svg>
  )
}

const TILT = ['-rotate-[1.5deg]', 'rotate-[1deg]', '-rotate-[0.5deg]', 'rotate-[1.25deg]']

export function ProofStrip() {
  const stamps = useStamps()
  const list = useRef<HTMLUListElement>(null)
  useStampPress(list)
  if (stamps.length === 0) return null
  return (
    <section aria-label="In numbers" className="relative mx-auto mt-14 w-full max-w-[46rem] px-6 lg:mt-16">
      <ul ref={list} className="flex flex-wrap justify-center gap-x-6 gap-y-8 sm:gap-x-8">
        {stamps.map((stamp, i) => (
          <li key={stamp.label} data-stamp="still" className={`stamp relative w-[calc(50%-12px)] max-w-[204px] sm:w-[200px] ${TILT[i % TILT.length]}`}>
            <StampPaper />
            <div className="stamp-frame relative m-[11px] flex aspect-[5/6] flex-col items-center justify-between px-3 pb-4 pt-5 text-center">
              <StampDrawing kind={stamp.drawing} />
              {/* Read as one line: "28,000+ QuickPass downloads". */}
              <div className="flex flex-col items-center gap-1.5">
                <p className="font-serif text-[clamp(36px,4vw,44px)] leading-none text-ink tabular-nums">
                  <span className="sr-only">{format(stamp.value) + (stamp.suffix ?? '')}</span>
                  <span aria-hidden="true" data-count={stamp.value} data-suffix={stamp.suffix ?? ''}>
                    {format(stamp.value) + (stamp.suffix ?? '')}
                  </span>
                </p>
                <p className="text-[14px] leading-[1.3] text-ink-2">{stamp.label}</p>
              </div>
            </div>
            <Postmark />
          </li>
        ))}
      </ul>
    </section>
  )
}
