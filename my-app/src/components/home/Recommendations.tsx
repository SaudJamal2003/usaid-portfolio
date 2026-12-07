import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { testimonials, type Testimonial } from '../../content/site'
import { SECTION_BODY, SectionHeading } from '../shared/SectionHeading'

/* Recommendations, staged as a chat. One card, narrow like a phone's: Usaid
   asks, the recommender types and answers (their words exactly, one
   bubble per paragraph), Usaid thanks them ("Delivered"), and a pill links
   to the full recommendation on LinkedIn. "Ask" chips below switch person:
   another chip stops the thread and plays theirs; the active one replays.

   The first thread plays once when the card scrolls into view
   (AUTOPLAY_FIRST). Before that, and with reduced motion always, the
   thread shows whole, so the card is never empty. The message area is as
   tall as the longest thread (every thread is laid out, invisibly, in the
   same grid cell), so nothing moves while one plays; under 640px it is a
   fixed height instead and scrolls, pinned to the newest message.

   For screen readers and without scripts, both recommendations are in the
   page as figures (blockquote, cite, name, role, date). With scripts they
   are visually hidden and the chat is aria-hidden; the chips, the LinkedIn
   pill and a polite live line ("Showing Talha Ahmed's recommendation")
   stay. Without scripts the chat is hidden and the figures show
   (index.css, .rec-chat / .rec-fallback, keyed on data-mode, which only
   the page's script sets).

   The backdrop is a calm dawn sky (scripts/rec-panel.mjs), passed in as
   `panel`: the pixel one here, the ink one from the sketch chunk. */

/** Play Talha's thread when the card first scrolls into view. false: wait for a chip. */
export const AUTOPLAY_FIRST = true

export type RecPanel = { wide: { src: string; width: number }[]; tall: string; pixelated: boolean }

const PIXEL_PANEL: RecPanel = {
  wide: [
    { src: '/home/recommendations/sky-800.webp', width: 800 },
    { src: '/home/recommendations/sky-1200.webp', width: 1200 },
    { src: '/home/recommendations/sky.webp', width: 1600 },
  ],
  tall: '/home/recommendations/sky-tall.webp',
  pixelated: true,
}

const ME = { initials: 'UA' }
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const utc = (iso: string) => new Date(`${iso}T00:00:00Z`)
/** "Mon, 30 Nov" */
const stamp = (iso: string) => {
  const d = utc(iso)
  return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`
}
/** "30 November 2026" */
const longDate = (iso: string) => {
  const d = utc(iso)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

type Item = { kind: 'me' | 'them'; text: string } | { kind: 'delivered' } | { kind: 'pill' }
const itemsOf = (t: Testimonial): Item[] => [
  ...t.framing.map((text) => ({ kind: 'me' as const, text })),
  ...t.quote.map((text) => ({ kind: 'them' as const, text })),
  { kind: 'me', text: t.reply },
  { kind: 'delivered' },
  { kind: 'pill' },
]

/* Pacing, in ms. */
const START = 250
const FRAMING_GAP = 450
const BEFORE_TYPING = 400
const typingTime = (text: string) => Math.round(Math.min(1400, Math.max(700, 600 + text.length * 3.2)))
const AFTER_BUBBLE = 380
const BEFORE_REPLY = 700
const DELIVERED_AFTER = 450
const PILL_AFTER = 500

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Avatar({ initials, show = true }: { initials: string; show?: boolean }) {
  return (
    <span className={`rec-avatar grid size-7 shrink-0 place-items-center rounded-full bg-raised-strong text-[11px] font-medium leading-none text-ink ${show ? '' : 'invisible'}`}>
      {initials}
    </span>
  )
}

function Pill({ href, live }: { href: string; live: boolean }) {
  const cls = 'rec-pill inline-flex min-h-9 items-center gap-1.5 rounded-[12px] border border-ink bg-surface px-3 text-[14px] font-medium leading-5 text-ink'
  const body = (
    <>
      Full recommendation on LinkedIn
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 10 10 4M5 4h5v5" />
      </svg>
    </>
  )
  return live ? (
    <a href={href} target="_blank" rel="noopener" className={`${cls} transition-colors hover:bg-raised`}>
      {body}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  ) : (
    <span className={cls}>{body}</span>
  )
}

/** A thread's rows, up to `shown` items, with the typing beat if on. */
function Rows({ person, shown, typing, animate, live }: { person: Testimonial; shown: number; typing: boolean; animate: boolean; live: boolean }) {
  const items = itemsOf(person)
  const visible = items.slice(0, shown)
  const pop = animate ? 'rec-pop' : ''
  const rows: ReactNode[] = []
  visible.forEach((item, i) => {
    const prev = visible[i - 1]
    const next = visible[i + 1]
    if (item.kind === 'delivered') {
      rows.push(
        <p key={i} aria-hidden="true" className={`rec-delivered -mt-1 mr-9 text-right text-[12px] leading-4 text-ink-3 ${pop}`}>
          Delivered
        </p>,
      )
      return
    }
    if (item.kind === 'pill') {
      rows.push(
        <div key={i} className={`mt-3 flex justify-center ${pop}`}>
          <Pill href={person.url} live={live} />
        </div>,
      )
      return
    }
    const mine = item.kind === 'me'
    const newGroup = !prev || !('text' in prev) || prev.kind !== item.kind
    // The avatar rides on the group's newest bubble (or moves to the typing beat).
    const lastOfGroup = !next || !('text' in next) || next.kind !== item.kind
    const showAvatar = mine ? lastOfGroup : lastOfGroup && !(typing && i === visible.length - 1)
    rows.push(
      <div key={i} aria-hidden="true" className={`flex items-end gap-2 ${mine ? 'justify-end' : ''} ${i === 0 ? '' : newGroup ? 'mt-4' : 'mt-1.5'}`}>
        {!mine && <Avatar initials={person.initials} show={showAvatar} />}
        <p
          className={`${mine ? 'rec-out origin-bottom-right rounded-[18px] rounded-br-[6px] bg-accent text-on-accent' : 'rec-in origin-bottom-left rounded-[18px] rounded-bl-[6px] bg-raised text-ink'} max-w-[78%] px-3.5 py-2 text-[15px] leading-[1.45] ${pop}`}
        >
          {item.text}
        </p>
        {mine && <Avatar initials={ME.initials} show={showAvatar} />}
      </div>,
    )
  })
  if (typing) {
    const last = visible[visible.length - 1]
    rows.push(
      <div key="typing" aria-hidden="true" className={`flex items-end gap-2 ${last && 'text' in last && last.kind === 'them' ? 'mt-1.5' : 'mt-4'} ${pop}`}>
        <Avatar initials={person.initials} />
        <span className="rec-in rec-typing flex h-9 items-center gap-1 rounded-[18px] rounded-bl-[6px] bg-raised px-3.5">
          {[0, 1, 2].map((dot) => (
            <span key={dot} className="rec-typing-dot size-[6px] rounded-full bg-ink-3" style={{ animationDelay: `${dot * 0.15}s` }} />
          ))}
        </span>
      </div>,
    )
  }
  return <>{rows}</>
}

export function Recommendations({ panel = PIXEL_PANEL }: { panel?: RecPanel }) {
  const [active, setActive] = useState(0)
  const [shown, setShown] = useState(Infinity)
  const [typing, setTyping] = useState(false)
  const [animate, setAnimate] = useState(false)
  const [announce, setAnnounce] = useState('')
  const timers = useRef<number[]>([])
  const card = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  const clear = () => {
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
  }

  const play = useCallback((index: number) => {
    clear()
    setActive(index)
    setTyping(false)
    if (reducedMotion()) {
      setAnimate(false)
      setShown(Infinity)
      return
    }
    setAnimate(true)
    setShown(0)
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))
    const person = testimonials[index]
    let t = START
    let n = 0
    for (let i = 0; i < person.framing.length; i++) {
      const k = ++n
      at(t, () => setShown(k))
      t += FRAMING_GAP
    }
    t += BEFORE_TYPING - FRAMING_GAP
    for (const text of person.quote) {
      at(t, () => setTyping(true))
      t += typingTime(text)
      const k = ++n
      at(t, () => {
        setTyping(false)
        setShown(k)
      })
      t += AFTER_BUBBLE
    }
    t += BEFORE_REPLY - AFTER_BUBBLE
    const reply = ++n
    at(t, () => setShown(reply))
    t += DELIVERED_AFTER
    const delivered = ++n
    at(t, () => setShown(delivered))
    t += PILL_AFTER
    const pill = n + 1
    at(t, () => setShown(pill))
  }, [])

  // Autoplay, once, when the card comes into view. Timers go on unmount.
  useEffect(() => {
    const node = card.current
    let observer: IntersectionObserver | undefined
    if (AUTOPLAY_FIRST && node && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return
          observer?.disconnect()
          play(0)
        },
        { threshold: 0.4 },
      )
      observer.observe(node)
    }
    return () => {
      observer?.disconnect()
      clear()
    }
  }, [play])

  // Small screens: keep the newest message in view.
  useEffect(() => {
    const el = scroller.current
    if (el && el.scrollHeight > el.clientHeight + 1) el.scrollTo({ top: el.scrollHeight, behavior: animate ? 'smooth' : 'auto' })
  }, [shown, typing, animate, active])

  if (testimonials.length === 0) return null
  const person = testimonials[active]

  const choose = (index: number) => {
    setAnnounce(`Showing ${testimonials[index].name}'s recommendation`)
    play(index)
  }

  return (
    <section id="recommendations" aria-labelledby="recommendations-title" className="mx-auto mt-section w-full max-w-page px-6 lg:px-8">
      <SectionHeading id="recommendations-title">Recommendations</SectionHeading>

      <div className={`${SECTION_BODY} rec-panel relative isolate overflow-hidden rounded-[14px] border-[0.5px] border-hairline-strong`}>
        <picture>
          <source media="(max-width: 639px)" srcSet={panel.tall} />
          <img
            src={panel.wide[1].src}
            srcSet={panel.wide.map((s) => `${s.src} ${s.width}w`).join(', ')}
            sizes="(min-width: 1120px) 1056px, 100vw"
            alt=""
            width={1600}
            height={854}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 -z-10 size-full object-cover"
            style={panel.pixelated ? { imageRendering: 'pixelated' } : undefined}
          />
        </picture>

        <div className="flex min-h-[640px] items-center justify-center px-3 py-8 sm:px-6 sm:py-12">
          {/* The chat (scripts on). */}
          <div ref={card} className="rec-chat rec-card w-full max-w-[460px] rounded-[16px] border border-hairline bg-surface font-display shadow-[var(--shadow-soft)]">
            <div aria-hidden="true" className="flex items-center justify-between px-5 pt-4">
              <span className="rec-label text-[14px] font-medium leading-5 text-ink">In their words</span>
              <span className="rec-tag rounded-full bg-accent-tint px-2.5 py-0.5 text-[12px] font-medium leading-5 text-ink">{person.tag}</span>
            </div>
            <p aria-hidden="true" className="rec-date mt-2 text-center text-[12px] font-medium leading-4 text-ink-3">
              {stamp(person.isoDate)}
            </p>

            <div ref={scroller} className="rec-messages mt-3 grid h-[440px] overflow-y-auto px-4 pb-4 sm:h-auto sm:overflow-visible">
              {/* Every thread, whole and invisible, in one cell: the area is as tall as the longest. */}
              {testimonials.map((t) => (
                <div key={t.id} aria-hidden="true" className="invisible col-start-1 row-start-1 hidden sm:block">
                  <Rows person={t} shown={Infinity} typing={false} animate={false} live={false} />
                </div>
              ))}
              <div className="col-start-1 row-start-1">
                <Rows person={person} shown={shown} typing={typing} animate={animate} live />
              </div>
            </div>

            <div className="rec-ask flex flex-wrap items-center gap-2 border-t border-hairline px-4 py-3">
              <span aria-hidden="true" className="mr-1 text-[14px] font-medium leading-5 text-ink-2">
                Ask
              </span>
              {testimonials.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={i === active}
                  onClick={() => choose(i)}
                  className={`rec-chip inline-flex min-h-9 items-center gap-1.5 rounded-[12px] border border-ink py-1 pl-1 pr-3 text-[14px] font-medium leading-5 transition-colors ${
                    i === active ? 'bg-ink text-bg' : 'bg-surface text-ink hover:bg-raised'
                  }`}
                >
                  <span aria-hidden="true" className={`rec-chip-avatar grid size-6 place-items-center rounded-full text-[10px] leading-none ${i === active ? 'bg-bg text-ink' : 'bg-raised-strong text-ink'}`}>
                    {t.initials}
                  </span>
                  {t.firstName}
                  <span className="sr-only"> {t.name.slice(t.firstName.length + 1)}</span>
                </button>
              ))}
            </div>
            <p className="sr-only" aria-live="polite">
              {announce}
            </p>
          </div>

          {/* The recommendations as text: read by screen readers, shown without scripts. */}
          <div className="rec-fallback grid w-full max-w-[560px] gap-4 font-display">
            {testimonials.map((t) => (
              <figure key={t.id} className="rounded-[16px] border border-hairline bg-surface p-5">
                <blockquote cite={t.url} className="flex flex-col gap-3 text-[16px] leading-[1.55] text-ink">
                  {t.quote.map((text, i) => (
                    <p key={i}>{text}</p>
                  ))}
                </blockquote>
                <figcaption className="mt-4 text-[14px] leading-5 text-ink-2">
                  <span className="block font-medium text-ink">{t.name}</span>
                  {t.role}, recommended on {t.source}, {longDate(t.isoDate)}
                </figcaption>
              </figure>
            ))}
            <noscript>
              <p className="text-center text-[14px] leading-5">
                <a href={testimonials[0].url} className="text-ink underline underline-offset-4">
                  Full recommendations on LinkedIn
                </a>
              </p>
            </noscript>
          </div>
        </div>
      </div>
    </section>
  )
}
