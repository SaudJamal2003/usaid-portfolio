import type { CSSProperties } from 'react'
import type { CaseMedia } from '../../content/caseStudies/types'
import { srcSetOf } from '../shared/srcSet'
import { Mount } from './Media'
import { hasMedia } from './sections'

/* "All screens": the real screens side by side in a strip that scrolls
   sideways, each at a readable height with its caption, loaded as it nears
   view, opening in the page's lightbox. */
type Props = {
  screens: CaseMedia[]
  /** The image's place among the page's images, for the lightbox. */
  at: (media: CaseMedia) => number
  onOpen: (index: number, opener: HTMLElement) => void
}

export function Gallery({ screens, at, onOpen }: Props) {
  return (
    <div>
      <h3 id="all-screens" className="font-serif text-[clamp(22px,2vw,26px)] leading-8 text-ink">
        All screens
      </h3>
      <p className="mt-1 text-[14px] leading-6 text-ink-2">
        {screens.length} screens. Scroll sideways, or open one to step through them.
      </p>
      <ul aria-labelledby="all-screens" className="mt-4 flex snap-x gap-3 overflow-x-auto px-1 pb-4 pt-1">
        {screens.filter(hasMedia).map((screen, i) => {
          const tall = screen.height > screen.width
          const ratio = screen.width / screen.height
          return (
            <li key={screen.src} className="shrink-0 snap-start">
              <figure className={tall ? '[--h:440px] sm:[--h:540px]' : '[--h:240px] sm:[--h:420px]'} style={{ '--r': ratio } as CSSProperties}>
                <Mount seed={300 + i}>
                  <button
                    type="button"
                    aria-label={`${screen.alt ?? screen.description}, open larger`}
                    aria-haspopup="dialog"
                    onClick={(e) => onOpen(at(screen), e.currentTarget)}
                    className="block cursor-zoom-in rounded-[10px]"
                  >
                    <img
                      src={screen.src}
                      srcSet={srcSetOf(screen.srcSet)}
                      sizes={screen.srcSet?.length ? `(min-width: 640px) ${Math.round((tall ? 540 : 420) * ratio)}px, ${Math.round((tall ? 440 : 240) * ratio)}px` : undefined}
                      alt=""
                      width={screen.width}
                      height={screen.height}
                      loading="lazy"
                      decoding="async"
                      className="block h-[var(--h)] w-[calc(var(--h)*var(--r))] max-w-none rounded-[10px]"
                    />
                  </button>
                </Mount>
                {screen.caption && <figcaption className="mt-2 w-[calc(var(--h)*var(--r))] text-[13px] leading-5 text-ink-2">{screen.caption}</figcaption>}
              </figure>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
