import { useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { lockScroll } from '../../lib/smoothScroll'
import { ChromeContext } from '../../mode/chromeContext'
import { useMode } from '../../mode/context'
import type { CaseMedia } from '../../content/caseStudies/types'
import { DRAFT } from './draft'
import { hasMedia } from './sections'
import { CASE_FULL_SIZES, srcSetOf } from '../shared/srcSet'

/* Images and videos on a case study page. Each sits in a mount like the
   grid's cards (14px frame, 10px image; sketch: an ink frame on the
   paper), at its own width and height so the space is held before it
   loads, with its caption under it. An image opens larger in the
   lightbox; a video shows its poster and plays on click, muted, never by
   itself. With no file yet it shows nothing, except in the draft view,
   where it is a placeholder saying what belongs there. */

const MOUNT = 'cs-mount relative rounded-[14px] border-[0.5px] border-hairline-strong bg-surface p-1.5 shadow-[var(--shadow-frame)]'

/** A slot with nothing in it yet: the draft view only. */
export function Missing({ label, className = '' }: { label: string; className?: string }) {
  return <p className={`rounded-[12px] border border-dashed border-ink-3 px-4 py-3 text-[13px] leading-5 text-ink-2 ${className}`}>{label}</p>
}

export function Mount({ seed, children, className = '' }: { seed: number; children: ReactNode; className?: string }) {
  const { Ink } = useContext(ChromeContext)
  return (
    <div className={`${MOUNT} ${className}`}>
      {Ink && <Ink.Frame seed={seed} />}
      {children}
    </div>
  )
}

type FigureProps = {
  media: CaseMedia | undefined
  /** Its place among the page's images, for the lightbox. */
  index?: number
  onOpen?: (index: number, opener: HTMLElement) => void
  seed: number
  /** Above the fold: load at once. */
  eager?: boolean
  className?: string
  /** The image's rendered width, where it is not the full article. */
  sizes?: string
}

export function Figure({ media, index = -1, onOpen, seed, eager = false, className = '', sizes = CASE_FULL_SIZES }: FigureProps) {
  if (!media) return null
  if (!hasMedia(media)) {
    if (!DRAFT) return null
    return (
      <div className={className}>
        <div className="flex w-full items-center justify-center rounded-[14px] border border-dashed border-ink-3 bg-raised px-4 text-center text-[13px] leading-5 text-ink-2" style={{ aspectRatio: `${media.width} / ${media.height}` }}>
          {media.video ? 'Video' : 'Image'}: {media.description}
        </div>
        {media.caption && <p className="mt-3 text-[13px] leading-5 text-ink-2">{media.caption}</p>}
      </div>
    )
  }
  const image = media.video ? (
    <video
      src={media.src}
      poster={media.video.poster}
      width={media.width}
      height={media.height}
      controls
      muted
      playsInline
      preload="none"
      aria-label={media.alt}
      className={`block h-auto w-full rounded-[10px] bg-raised ${media.mono ? 'grayscale' : ''}`}
    />
  ) : (
    <button
      type="button"
      aria-label={`${media.alt ?? media.description}, open larger`}
      aria-haspopup="dialog"
      data-cursor="Open"
      onClick={(e) => onOpen?.(index, e.currentTarget)}
      className="block w-full cursor-zoom-in rounded-[10px]"
    >
      <img
        src={media.src}
        srcSet={srcSetOf(media.srcSet)}
        sizes={media.srcSet?.length ? sizes : undefined}
        alt=""
        width={media.width}
        height={media.height}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={eager ? 'high' : undefined}
        className="block h-auto w-full rounded-[10px]"
      />
    </button>
  )
  return (
    <figure className={className}>
      <Mount seed={seed}>
        {image}
        {media.loop && !media.video && <Loop loop={media.loop} />}
      </Mount>
      {media.caption && <figcaption className="mt-3 text-[13px] leading-5 text-ink-2">{media.caption}</figcaption>}
    </figure>
  )
}

/* ---- The cover's loop ---------------------------------------------------- */

/* A muted loop laid over the image it starts from. Nothing of it is in the
   built page: the video is made here, after the load event, so the image
   stays the largest paint and the only early download. It plays while the
   figure is in view and pauses when it leaves; it fades in once it is
   actually playing, so the image never blinks. The image is its poster:
   a poster attribute would be painted after the load event, the same size
   as the image, and would become the page's largest paint instead. With reduced motion (now or
   later) it stops and the image shows. The button pauses and resumes it
   (moving content over five seconds needs a way to stop it). The image
   underneath keeps the lightbox click: the video takes no pointer events.
   With Save-Data on, it waits for Play (the video downloads nothing until
   then). Under 700px wide it plays the smaller files. In sketch mode it
   never starts (the still shows, no button, no video file is asked for). */
function Loop({ loop }: { loop: NonNullable<CaseMedia['loop']> }) {
  const box = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)
  const [inView, setInView] = useState(false)
  const [reduced, setReduced] = useState(true)
  const [paused, setPaused] = useState(false)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotion = () => setReduced(motion.matches)
    onMotion()
    motion.addEventListener('change', onMotion)
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    const start = () => {
      if (connection?.saveData) setPaused(true)
      setReady(true)
    }
    if (document.readyState === 'complete') start()
    else window.addEventListener('load', start, { once: true })
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.25 })
    if (box.current) io.observe(box.current)
    return () => {
      motion.removeEventListener('change', onMotion)
      window.removeEventListener('load', start)
      io.disconnect()
    }
  }, [])

  const { mode } = useMode()
  const on = ready && !reduced && mode !== 'sketch'
  useEffect(() => {
    const v = video.current
    if (!v) return
    if (inView && !paused) v.play().catch(() => setPlaying(false))
    else v.pause()
  }, [on, inView, paused])

  return (
    <div ref={box} role={on ? 'group' : undefined} aria-label={on ? loop.label : undefined} className="pointer-events-none absolute inset-1.5">
      {on && (
        <>
          <video
            ref={video}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            tabIndex={-1}
            onPlaying={() => setPlaying(true)}
            className={`block size-full rounded-[10px] object-cover transition-opacity duration-300 ${playing ? 'opacity-100' : 'opacity-0'}`}
          >
            {loop.small && <source src={loop.small.webm} type="video/webm" media="(max-width: 699px)" />}
            {loop.small && <source src={loop.small.mp4} type="video/mp4" media="(max-width: 699px)" />}
            <source src={loop.webm} type="video/webm" />
            <source src={loop.mp4} type="video/mp4" />
          </video>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            data-cursor={paused ? 'Play' : 'Pause'}
            className="cs-button pointer-events-auto absolute bottom-3 right-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-[10px] border border-ink bg-surface px-3 text-[13px] font-medium text-ink"
          >
            {paused ? 'Play' : 'Pause'}
            <span className="sr-only"> the cover animation</span>
          </button>
        </>
      )}
    </div>
  )
}

/* ---- The lightbox -------------------------------------------------------- */

type LightboxProps = {
  images: (CaseMedia & { src: string })[]
  /** The open image's index, or -1 when shut. */
  open: number
  onChange: (index: number) => void
  /** Where focus goes back to on close. */
  opener: HTMLElement | null
}

/* A modal <dialog>: the page behind it is inert, so focus stays inside;
   Escape closes it; focus goes back to the image that opened it. The
   arrow keys step through the page's images when there is more than one.
   It opens and closes at once, so there is nothing to reduce for reduced
   motion. */
export function Lightbox({ images, open, onChange, opener }: LightboxProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const { Ink } = useContext(ChromeContext)
  const image = open >= 0 ? images[open] : undefined
  const many = images.length > 1
  // The page behind holds still while it is open.
  const isOpen = !!image
  useEffect(() => (isOpen ? lockScroll() : undefined), [isOpen])

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (image && !el.open) {
      el.showModal()
      // The dialog would focus its first button; start on Close.
      closeButton.current?.focus()
    }
    if (!image && el.open) el.close()
  }, [image])

  const close = () => {
    onChange(-1)
    opener?.focus()
  }
  const step = (by: number) => onChange((open + by + images.length) % images.length)

  return (
    <dialog
      ref={dialog}
      data-lenis-prevent=""
      aria-label={image ? (image.alt ?? image.description) : 'Image'}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onKeyDown={(e) => {
        // Tab wraps round the dialog's buttons instead of leaving for the
        // browser's own controls.
        if (e.key === 'Tab') {
          const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button')]
          const edge = e.shiftKey ? buttons[0] : buttons[buttons.length - 1]
          if (document.activeElement === edge) {
            e.preventDefault()
            ;(e.shiftKey ? buttons[buttons.length - 1] : buttons[0])?.focus()
          }
          return
        }
        if (!many) return
        if (e.key === 'ArrowRight') step(1)
        else if (e.key === 'ArrowLeft') step(-1)
      }}
      onClick={(e) => e.target === e.currentTarget && close()}
      className="cs-lightbox m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 text-ink backdrop:bg-[var(--scrim)]"
    >
      {image && (
        <div className="flex size-full flex-col items-center justify-center gap-3 p-4 sm:p-8" onClick={(e) => e.target === e.currentTarget && close()}>
          <figure className="relative flex max-h-full min-h-0 max-w-[min(100%,1400px)] flex-col">
            <div className="relative min-h-0 rounded-[14px] border-[0.5px] border-hairline-strong bg-surface p-1.5 cs-mount">
              {Ink && <Ink.Frame seed={open * 31 + 7} />}
              <img
                src={image.src}
                srcSet={srcSetOf(image.srcSet)}
                sizes={image.srcSet?.length ? '(min-width: 640px) min(calc(100vw - 76px), 1388px), calc(100vw - 44px)' : undefined}
                alt={image.alt ?? ''}
                width={image.width}
                height={image.height}
                className="block h-auto max-h-[calc(100dvh-160px)] w-auto max-w-full rounded-[10px] object-contain"
              />
            </div>
            {image.caption && <figcaption className="mt-3 text-[13px] leading-5 text-ink-2">{image.caption}</figcaption>}
          </figure>
          <div className="flex items-center gap-2">
            {many && (
              <button type="button" onClick={() => step(-1)} className="cs-button rounded-[12px] border border-ink bg-surface px-4 py-2 text-[14px] font-medium text-ink">
                Previous
              </button>
            )}
            {many && (
              <p aria-live="polite" className="px-2 text-[13px] tabular-nums text-ink-2">
                {open + 1} of {images.length}
              </p>
            )}
            {many && (
              <button type="button" onClick={() => step(1)} className="cs-button rounded-[12px] border border-ink bg-surface px-4 py-2 text-[14px] font-medium text-ink">
                Next
              </button>
            )}
            <button ref={closeButton} type="button" data-cursor="Close" onClick={close} className="cs-button rounded-[12px] border border-ink bg-surface px-4 py-2 text-[14px] font-medium text-ink">
              Close
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
