import { useEffect, useRef, useState } from 'react'
import { testimonials, type Testimonial } from '../../content/site'
import { SECTION_BODY, SectionHeading } from '../shared/SectionHeading'

/* Recommendations: each one a chat thread, the recommender's paragraphs as
   their bubbles, word for word. Real recommendations only (content/site.ts);
   none renders nothing. No replies, no ratings.

   Motion, once: when a thread scrolls into view, a short typing beat, then
   its bubbles one after another. The page as served shows every bubble, so
   without scripts, and under reduced motion, everything is there from the
   start. A thread already on screen when the script wakes up stays as it
   is; only a thread still below the fold is hidden, and only by opacity
   (every bubble keeps its place, so nothing moves and screen readers read
   all of it). The pacing is the old chat section's (git 9e76df5^,
   home/InTheirWords.tsx). */

const START_DELAY = 250
const TYPING = 900
const NEXT_PAUSE = 420
/** The second thread starts a beat after the first, when both enter together. */
const THREAD_STAGGER = 650

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** null: all shown (the server's state). A number: how many are shown. */
function usePlayback(count: number, delay: number) {
  const ref = useRef<HTMLElement>(null)
  const [shown, setShown] = useState<number | null>(null)
  const [typing, setTyping] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node || reducedMotion() || !('IntersectionObserver' in window)) return
    const timers: number[] = []
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))
    let first = true
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (first) {
          first = false
          // Already in view: leave it as served.
          if (entry.isIntersecting) return observer.disconnect()
          setShown(0)
          return
        }
        if (!entry.isIntersecting) return
        observer.disconnect()
        let t = delay + START_DELAY
        at(t, () => setTyping(true))
        t += TYPING
        for (let i = 0; i < count; i++) {
          if (i > 0) t += NEXT_PAUSE
          at(t, () => {
            setTyping(false)
            setShown(i + 1)
          })
        }
      },
      { rootMargin: '0px 0px -15% 0px' },
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      timers.forEach((id) => window.clearTimeout(id))
    }
  }, [count, delay])

  return { ref, shown, typing }
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

function Thread({ item, index }: { item: Testimonial; index: number }) {
  const { ref, shown, typing } = usePlayback(item.paragraphs.length, index * THREAD_STAGGER)

  return (
    <figure ref={ref} className="rec-card flex h-full flex-col rounded-[12px] border border-ink bg-surface p-5 sm:p-6">
      <figcaption className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="rec-avatar grid size-10 shrink-0 place-items-center rounded-full bg-raised-strong font-display text-[14px] font-medium leading-none text-ink ring-2 ring-accent ring-offset-2 ring-offset-surface"
        >
          {initials(item.name)}
        </span>
        <span className="min-w-0 font-display">
          <span className="rec-name block text-[16px] font-medium leading-6 text-ink">{item.name}</span>
          <span className="rec-role block text-[14px] leading-5 text-ink-2">
            {item.role}, {item.company}
          </span>
        </span>
      </figcaption>

      <blockquote cite={item.url} className="relative mt-5 flex flex-col items-start gap-2">
        {item.paragraphs.map((text, i) => (
          <p
            key={i}
            className={`rec-bubble max-w-[92%] rounded-[16px] rounded-tl-[4px] bg-raised px-4 py-3 font-display text-[16px] leading-[1.55] text-ink transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none ${
              shown !== null && i >= shown ? 'translate-y-1 opacity-0' : ''
            }`}
          >
            {text}
          </p>
        ))}
        {typing && (
          <span aria-hidden="true" className="rec-bubble rec-typing absolute left-0 top-0 flex h-11 items-center gap-1 rounded-[16px] rounded-tl-[4px] bg-raised px-4">
            {[0, 1, 2].map((dot) => (
              <span key={dot} className="rec-typing-dot size-[6px] rounded-full bg-ink-3" style={{ animationDelay: `${dot * 0.15}s` }} />
            ))}
          </span>
        )}
      </blockquote>

      <p className="mt-auto pt-5 font-display text-[14px] leading-5">
        <a
          href={item.url}
          className="rec-source text-ink-2 underline decoration-hairline-strong underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
        >
          Recommended on {item.source} · {item.date}
        </a>
      </p>
    </figure>
  )
}

export function Recommendations() {
  if (testimonials.length === 0) return null

  return (
    <section id="recommendations" aria-labelledby="recommendations-title" className="mx-auto mt-section w-full max-w-page px-6 lg:px-8">
      <SectionHeading id="recommendations-title">Recommendations</SectionHeading>
      <ul className={`${SECTION_BODY} grid gap-6 md:grid-cols-2`}>
        {testimonials.map((item, i) => (
          <li key={item.name}>
            <Thread item={item} index={i} />
          </li>
        ))}
      </ul>
    </section>
  )
}
