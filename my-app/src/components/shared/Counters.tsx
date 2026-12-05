import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { addFrameTask } from '../../lib/frameLoop'
import { format, useCounters, type Counter } from './counterData'

/* The home page's numbers, the same in every mode: three columns, each a
   small drawing that counts the figure out, the figure, its label and a
   caption that says what the drawing counts. Only Usaid's real figures:
   QuickPass downloads and societies (content/site.ts) and the companies
   counted from Experience. The "years designing" slot stays hidden until
   he gives the year he started (proof.designingSince).

   The look is the mode's: pixel cells in the accent in light and dark
   (default/PixelCounters.tsx), ink on paper in sketch
   (home/InkCounters.tsx, in the sketch chunk). Both are drawn from the
   same cells here.

   Motion, once, the first time the section comes into view: the cells
   light up one after another (CSS, index.css .counter-cell), then each
   figure counts up. The HTML always carries the final figures; screen
   readers read a copy that never moves. Reduced motion: everything at
   its end state, no count. */

/* ---- The reveal -------------------------------------------------------- */

const STAGGER = 20
const CELL_MS = 160
const COUNT_MS = 900

function useReveal(section: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = section.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const figures = [...root.querySelectorAll<HTMLElement>('[data-count]')]
    type Count = { el: HTMLElement; value: number; suffix: string; start: number }
    const counts = new Set<Count>()
    const task = addFrameTask((now) => {
      for (const c of counts) {
        const p = Math.min(1, Math.max(0, (now - c.start) / COUNT_MS))
        const eased = 1 - Math.pow(1 - p, 3)
        c.el.textContent = format(Math.round(c.value * eased)) + c.suffix
        if (p >= 1) counts.delete(c)
      }
      return counts.size > 0
    })

    // The state goes on the list: the CSS hides and lights the cells.
    const list = root.querySelector<HTMLElement>('ul')
    if (!list) return
    list.dataset.counters = 'waiting'
    for (const el of figures) el.textContent = format(0) + (el.dataset.suffix ?? '')
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        list.dataset.counters = 'lit'
        const now = performance.now()
        for (const el of figures) {
          // Each figure counts once its own drawing has lit up.
          const cells = Number(el.dataset.cells ?? 0)
          counts.add({ el, value: Number(el.dataset.count), suffix: el.dataset.suffix ?? '', start: now + cells * STAGGER + CELL_MS })
        }
        task.wake()
      },
      { threshold: 0.35 },
    )
    io.observe(root)
    return () => {
      io.disconnect()
      task.remove()
      // Leave the page as rendered: final figures, every cell showing.
      delete list.dataset.counters
      for (const el of figures) el.textContent = format(Number(el.dataset.count)) + (el.dataset.suffix ?? '')
    }
  }, [section])
}

/* ---- The shared structure ------------------------------------------------ */

type Props = {
  /** The mode's drawing for one counter. */
  drawing: (counter: Counter) => ReactNode
  /** The rule along the top of each column. */
  rule: ReactNode
  /** The figure's type. */
  figureClass: string
  className?: string
}

export function Counters({ drawing, rule, figureClass, className = '' }: Props) {
  const counters = useCounters()
  const section = useRef<HTMLElement>(null)
  useReveal(section)
  return (
    <section ref={section} aria-label="In numbers" className={`counters mx-auto mt-section-sm w-full max-w-page px-6 lg:px-8 ${className}`}>
      <ul className="grid grid-cols-1 gap-11 min-[720px]:grid-cols-3 min-[720px]:gap-7">
        {counters.map((c) => (
          <li key={c.id} className="relative pt-6">
            {rule}
            <div className="flex items-center gap-6 min-[720px]:flex-col min-[720px]:items-start min-[720px]:gap-5">
              {/* One height for every drawing, standing on its baseline;
                  stacked, one width, so the figures line up. */}
              <div className="flex h-16 w-[132px] shrink-0 items-end min-[720px]:w-auto">{drawing(c)}</div>
              <div className="min-w-0">
                <p className={`whitespace-nowrap leading-none text-ink tabular-nums ${figureClass}`}>
                  <span className="sr-only">{format(c.value) + c.suffix}</span>
                  <span aria-hidden="true" data-count={c.value} data-suffix={c.suffix} data-cells={c.cells.filter((x) => x.state !== 'off').length}>
                    {format(c.value) + c.suffix}
                  </span>
                </p>
                <p className="mt-3 text-[15px] leading-6 text-ink">{c.label}</p>
                <p className="mt-1 text-[12px] leading-4 text-ink-2">{c.caption}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
