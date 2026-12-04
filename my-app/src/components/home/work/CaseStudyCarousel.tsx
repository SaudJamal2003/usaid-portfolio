import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { handleLinkClick } from '../../../router'
import { person } from '../../../content/site'
import { bestSingleSource, optimisedSources } from '../../../content/media'
import { CarouselEngine, COVER_ZOOM } from './carouselEngine'
import { useClientState } from '../../../lib/hydration'
import type { ProjectMeta } from './projectMeta'

export type CarouselProject = {
  slug: string
  name: string
  description: string
  cover: string
  /** Case study page, where one has been built. */
  href?: string
  meta: ProjectMeta
}

const DEFAULT_FOCUS = { x: 0.5, y: 0.5 }
/* AVIF and WebP first where the snapshot has them; the original stays the
   <img> fallback, which is also the element the engine fades out. Until
   `load` the sources are left off, so nothing downloads (see `near`). */
function CoverPicture({ src, load, children }: { src: string; load: boolean; children: ReactNode }) {
  const sources = optimisedSources(src)
  if (!sources) return <>{children}</>
  return (
    <picture className="contents">
      {load && <source srcSet={sources.avif} type="image/avif" />}
      {load && <source srcSet={sources.webp} type="image/webp" />}
      {children}
    </picture>
  )
}

/* NDA cards: the cover is blurred past recognition, in both renderers. */
const NDA_BLUR_PX = 24
const NDA_NOTE = 'Under NDA, email me for details'
const ndaMailto = (name: string) =>
  `mailto:${person.email}?subject=${encodeURIComponent(`${name} (under NDA)`)}`

/* Scroll distance per card while pinned, in viewport heights. */
const SCROLL_PER_CARD_SVH = 80

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** The caption sentence, with its highlight phrase picked out when present. */
function Result({ text, highlight }: { text: string; highlight?: string }) {
  const at = highlight ? text.indexOf(highlight) : -1
  if (!highlight || at < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded-[4px] bg-accent/15 px-[3px] text-accent-deep [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">
        {highlight}
      </mark>
      {text.slice(at + highlight.length)}
    </>
  )
}

/* Pinned (default): the section sticks for (n - 1) x 80svh of scroll and the
   page scroll moves the carousel, through the WebGL lens.
   prefers-reduced-motion: none of that, just a flat swipeable carousel. */
const INPUTS = ['scroll', 'wheel', 'pointermove', 'pointerdown', 'keydown', 'touchstart'] as const
let engaged = false

/** Runs fn on the visitor's first input (at once if there has been one).
    Returns a cancel. */
function afterFirstInput(fn: () => void) {
  if (engaged) {
    fn()
    return () => {}
  }
  const stop = () => INPUTS.forEach((type) => window.removeEventListener(type, go))
  function go() {
    engaged = true
    stop()
    fn()
  }
  INPUTS.forEach((type) => window.addEventListener(type, go, { passive: true }))
  return stop
}

export function CaseStudyCarousel({ projects }: { projects: CarouselProject[] }) {
  const n = projects.length
  const [active, setActive] = useState(0)
  const [pinned] = useClientState(true, () => !prefersReducedMotion())

  const wrapperRef = useRef<HTMLDivElement>(null)
  const pinRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasHostRef = useRef<HTMLDivElement>(null)
  const cursorRef = useRef<HTMLDivElement>(null)
  const slideRefs = useRef<HTMLDivElement[]>([])
  const cardRefs = useRef<HTMLElement[]>([])
  const imageRefs = useRef<HTMLImageElement[]>([])
  const captionRefs = useRef<HTMLDivElement[]>([])
  const engineRef = useRef<CarouselEngine | null>(null)

  /* The covers are fetched once the section is within a screen of view,
     not from the first byte: on a phone the carousel sits inside Chrome's
     lazy-load distance, and its ~250 kB of covers would share the hero's
     bandwidth. Without scripting the <noscript> copies show instead. */
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = wrapperRef.current
    if (!el || near) return
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: '100% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [near])

  /* The engine is rebuilt only when the set of projects changes. */
  const projectKey = projects.map((p) => `${p.slug}|${p.cover}`).join(',')

  useEffect(() => {
    const pin = pinRef.current
    const stage = stageRef.current
    const canvasHost = canvasHostRef.current
    const cursor = cursorRef.current
    if (!pin || !stage || !canvasHost || !cursor || n === 0) return

    /* Smooth page scroll for the home page. Ticked by the engine's frame
       loop (autoRaf off), so the page has exactly one rAF loop. Held off
       while the intro loader has the page locked. */
    const lenis = pinned
      ? new Lenis({
          autoRaf: false,
          lerp: 0.1,
          virtualScroll: () => document.body.style.overflow !== 'hidden',
        })
      : null

    const engine = new CarouselEngine(
      {
        wrapper: pinned ? wrapperRef.current : null,
        pin,
        stage,
        canvasHost,
        cursor,
        slides: slideRefs.current.slice(0, n),
        cards: cardRefs.current.slice(0, n),
        images: imageRefs.current.slice(0, n),
        captions: captionRefs.current.slice(0, n),
      },
      {
        pinned,
        lenis,
        cards: projects.map((p, i) => ({
          src: bestSingleSource(p.cover),
          image: () => imageRefs.current[i],
          focus: p.meta.focus ?? DEFAULT_FOCUS,
          zoom: p.meta.zoom ?? COVER_ZOOM,
          nda: p.meta.nda === true,
        })),
        onActiveChange: setActive,
      },
    )
    engineRef.current = engine

    /* WebGL (and OGL with it) loads only once the section is getting close
       and the visitor has done something (scrolled, pointed, pressed a
       key), so it costs the first paint and the page's first seconds
       nothing: setting up the lens is one long task on a slow phone. Until
       then the flat HTML carousel shows. */
    let stopWaiting = () => {}
    const approach = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          approach.disconnect()
          // The covers start loading no later than the lens that draws them.
          setNear(true)
          stopWaiting = afterFirstInput(() => void engine.enableLens())
        }
      },
      { rootMargin: '600px 0px' },
    )
    approach.observe(pin)

    /* Per-frame work pauses whenever the stage is off screen. */
    const visibility = new IntersectionObserver((entries) => {
      engine.setVisible(entries[entries.length - 1].isIntersecting)
    })
    visibility.observe(pin)

    return () => {
      approach.disconnect()
      stopWaiting()
      visibility.disconnect()
      engine.dispose()
      lenis?.destroy()
      engineRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- projectKey stands in for projects
  }, [projectKey, n, pinned])

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      engineRef.current?.next()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      engineRef.current?.prev()
    }
  }

  if (n === 0) return null
  const current = projects[active]

  return (
    <div
      ref={wrapperRef}
      style={pinned ? { height: `calc(100svh + ${(n - 1) * SCROLL_PER_CARD_SVH}svh)` } : undefined}
    >
      <div
        ref={pinRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Case studies"
        aria-describedby="case-carousel-help"
        tabIndex={0}
        onKeyDown={onKeyDown}
        className={`case-carousel focus-visible:outline-offset-[-8px] focus-visible:[&_[data-active=true]_[data-card]]:outline-3 focus-visible:[&_[data-active=true]_[data-card]]:outline-offset-4 focus-visible:[&_[data-active=true]_[data-card]]:outline-accent-text ${
          pinned ? 'sticky top-0 h-[100svh] overflow-hidden' : 'case-carousel--free relative'
        }`}
      >
        <p id="case-carousel-help" className="sr-only">
          {pinned
            ? 'Scroll, or use the left and right arrow keys, to move between case studies.'
            : 'Use the left and right arrow keys to move between case studies.'}
        </p>

        <div
          ref={stageRef}
          className="case-carousel__stage relative grid touch-pan-y select-none [@media(pointer:fine)]:cursor-none"
        >
          {projects.map((project, i) => {
            const isActive = i === active
            const focus = project.meta.focus ?? DEFAULT_FOCUS
            const nda = project.meta.nda === true
            const result = nda ? NDA_NOTE : (project.meta.result ?? project.description)
            const href = nda ? ndaMailto(project.name) : project.href
            const Card = href ? 'a' : 'div'
            const label = nda
              ? `${project.name}, under NDA. Email Usaid for details`
              : project.href
                ? `Open the ${project.name} case study`
                : `${project.name}, case study coming soon`

            return (
              <div
                key={project.slug}
                ref={(el) => {
                  if (el) slideRefs.current[i] = el
                }}
                data-slide-index={i}
                data-active={isActive}
                role="group"
                aria-roledescription="slide"
                aria-label={`${project.name}, ${i + 1} of ${n}`}
                aria-hidden={!isActive}
                className="relative col-start-1 row-start-1 w-[var(--cw)] justify-self-center will-change-transform"
              >
                <Card
                  ref={(el: HTMLElement | null) => {
                    if (el) cardRefs.current[i] = el
                  }}
                  data-card
                  {...(href && {
                    href,
                    // Case studies route in-app; an NDA email leaves the site.
                    ...(!nda && {
                      onClick: (e: MouseEvent<HTMLElement>) => handleLinkClick(e, href),
                    }),
                  })}
                  aria-label={label}
                  tabIndex={isActive && href ? 0 : -1}
                  className="paper-mat block h-[var(--ch)] w-full overflow-hidden outline-offset-4"
                >
                  <span className="paper-mat-cover block size-full overflow-hidden">
                  <CoverPicture src={project.cover} load={near}>
                  <img
                    ref={(el) => {
                      if (el) imageRefs.current[i] = el
                    }}
                    src={near ? project.cover : undefined}
                    data-pending={near ? undefined : ''}
                    alt={`${project.name} case study cover`}
                    // Once near, all of them: the cards off to the side are
                    // the lens's textures too.
                    loading={near ? 'eager' : 'lazy'}
                    decoding="async"
                    draggable={false}
                    className="size-full object-cover"
                    style={{
                      // NDA covers are only ever shown blurred.
                      ...(nda && { filter: `blur(${NDA_BLUR_PX}px)` }),
                      objectPosition: `${focus.x * 100}% ${focus.y * 100}%`,
                      // Same crop as the WebGL texture, so the hand-over is seamless.
                      transform: `scale(${project.meta.zoom ?? COVER_ZOOM})`,
                      transformOrigin: `${focus.x * 100}% ${focus.y * 100}%`,
                    }}
                  />
                  </CoverPicture>
                  <noscript>
                    <img src={project.cover} alt="" loading="lazy" className="size-full object-cover" />
                  </noscript>
                  </span>
                </Card>

                <div
                  ref={(el) => {
                    if (el) captionRefs.current[i] = el
                  }}
                  data-caption
                  className="mt-4 flex flex-col gap-[12px] md:flex-row md:items-start md:justify-between md:gap-[40px]"
                >
                  <div className="flex shrink-0 flex-col gap-2">
                    <div className="flex items-center gap-[8px]">
                      {project.meta.logo && (
                        <img
                          src={project.meta.logo.src}
                          width={project.meta.logo.width}
                          height={project.meta.logo.height}
                          alt=""
                          className="h-[24px] w-auto"
                        />
                      )}
                      <h3 className="font-serif text-[28px] leading-[1] text-ink md:text-[32px]">
                        {project.name}
                      </h3>
                    </div>
                    {project.meta.tags && project.meta.tags.length > 0 && (
                      <ul className="flex flex-wrap gap-2" aria-label="Tags">
                        {project.meta.tags.map((tag) => (
                          <li
                            key={tag}
                            className="ink-tag rounded-[6px] px-[8px] py-[2px] text-[14px] leading-[20px]"
                          >
                            {tag}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {result && (
                    <p className="text-[16px] font-medium leading-[1.45] text-ink md:max-w-[52%] md:text-[clamp(16px,1.3vw,19px)]">
                      <Result text={result} highlight={nda ? undefined : project.meta.highlight} />
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* The bent, frosted cards. Covers the whole pinned stage, above the
            HTML, and never takes the pointer. */}
        <div
          ref={canvasHostRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
        />

        <div className="relative z-20 mt-[28px] flex items-center justify-center gap-[12px]">
          <button
            type="button"
            onClick={() => engineRef.current?.prev()}
            className="sr-only rounded-full bg-ink px-[12px] py-2 text-[14px] font-medium text-bg focus-visible:not-sr-only focus-visible:inline-flex focus-visible:min-h-11 focus-visible:items-center"
          >
            Previous case study
          </button>
          <div className="flex items-center gap-2" aria-hidden="true">
            {projects.map((project, i) => (
              <span
                key={project.slug}
                onClick={() => engineRef.current?.goTo(i)}
                className={`h-[6px] cursor-pointer rounded-full transition-colors duration-200 ease-out ${
                  i === active ? 'w-[30px] bg-ink-line' : 'w-[6px] bg-ink-line/25 hover:bg-ink-line/50'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => engineRef.current?.next()}
            className="sr-only rounded-full bg-ink px-[12px] py-2 text-[14px] font-medium text-bg focus-visible:not-sr-only focus-visible:inline-flex focus-visible:min-h-11 focus-visible:items-center"
          >
            Next case study
          </button>
        </div>

        <p className="sr-only" aria-live="polite">
          {`${current.name}, ${active + 1} of ${n}`}
        </p>

        {/* Dot cursor. Fine pointers only; the engine moves it. Over the
            settled centre card it grows into the old hover label. */}
        <div
          ref={cursorRef}
          aria-hidden="true"
          data-visible="false"
          data-label="false"
          className="case-cursor pointer-events-none fixed left-0 top-0 z-50 hidden [@media(pointer:fine)]:block"
        >
          <span className="case-cursor__dot" />
          <span className="case-cursor__label whitespace-nowrap rounded-full border border-ink-line bg-surface px-4 pb-1.5 pt-1 font-hand text-[22px] font-semibold leading-none text-ink-line">
            {current.meta.nda ? 'Email me for details' : current.href ? 'Click me' : 'Coming soon'}
          </span>
        </div>
      </div>
    </div>
  )
}
