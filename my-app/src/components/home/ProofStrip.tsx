import { useEffect, useRef } from 'react'
import { useContent } from '../../content/context'
import { experience, filled, proof, type ProofFigure } from '../../content/site'

const format = (n: number) => n.toLocaleString('en-US')

/* The hero's stats, on glass cards under the actions, in the same column
   as the hero's text. Only real figures: the two QuickPass numbers Usaid
   gave, and two counted from the site itself, so they always match what
   the page shows. "Years designing" stays hidden until he gives the year
   he started. */
function useFigures(): ProofFigure[] {
  const content = useContent()
  // Case studies: every project on the site that opens one.
  const caseStudies = new Set((content?.projects ?? []).map((p) => p.caseStudySlug).filter(Boolean)).size
  const since = filled(proof.designingSince)
  return [
    proof.quickPassDownloads,
    proof.quickPassSocieties,
    { value: experience.length, label: experience.length === 1 ? 'company' : 'companies' },
    { value: caseStudies, label: caseStudies === 1 ? 'case study' : 'case studies' },
    ...(since ? [{ value: new Date().getFullYear() - since, suffix: '+', label: 'years designing' }] : []),
  ].filter((f) => f.value > 0)
}

/* The figure counts up from zero the first time it scrolls into view. The
   final number is what the page is rendered with (and what screen readers
   get, from the sr-only copy); with reduced motion, or when the card is
   already on screen at load, it simply stays put. */
function CountUp({ value, suffix = '' }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const box = el.getBoundingClientRect()
    if (box.top < window.innerHeight && box.bottom > 0) return
    el.textContent = format(0) + suffix
    let frame = 0
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        const start = performance.now()
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / 1100)
          const eased = 1 - Math.pow(1 - p, 3)
          el.textContent = format(Math.round(value * eased)) + suffix
          if (p < 1) frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
      },
      { threshold: 0.6 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(frame)
      el.textContent = format(value) + suffix
    }
  }, [value, suffix])

  return (
    <span ref={ref} aria-hidden="true">
      {format(value) + suffix}
    </span>
  )
}

export function ProofStrip() {
  const figures = useFigures()
  if (figures.length === 0) return null
  return (
    <section aria-label="In numbers" className="relative isolate mx-auto mt-14 w-full max-w-[46rem] px-6 lg:mt-16">
      {/* The colour the glass blurs: soft, static, from the palette. */}
      <div aria-hidden="true" className="stats-tone pointer-events-none absolute inset-x-0 -inset-y-10 -z-10 sm:-inset-x-6" />
      <dl className="grid grid-cols-2 gap-3 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none">
        {figures.map((figure) => (
          <div key={figure.label} className="glass-card flex flex-col-reverse justify-end gap-1.5 rounded-card px-4 py-4 text-left">
            <dt className="text-[14px] leading-5 text-ink-2">{figure.label}</dt>
            <dd className="font-display text-[clamp(26px,2.6vw,32px)] font-medium leading-none tracking-[-0.03em] text-ink tabular-nums">
              <span className="sr-only">{format(figure.value) + (figure.suffix ?? '')}</span>
              <CountUp value={figure.value} suffix={figure.suffix} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
