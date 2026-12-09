import { useState } from 'react'
import type { CaseStudyPage } from '../../content/caseStudies/types'
import { Mount } from './Media'

/* A small pixel loop with its caption: a strip of 8 frames stepped by CSS
   (index.css, .cs-reaction), drawn by scripts/reactions.mjs. With reduced
   motion it holds the first frame. It loops, so it has a way to stop it. */
export function Reaction({ reaction }: { reaction: NonNullable<CaseStudyPage['problem']['reaction']> }) {
  const [paused, setPaused] = useState(false)
  return (
    <figure className="w-full max-w-[398px]">
      <Mount seed={140}>
        <div role="img" aria-label={reaction.alt} className="cs-reaction aspect-[16/9] overflow-hidden rounded-[10px]" data-paused={paused || undefined}>
          <img
            src={reaction.src}
            alt=""
            width={1024}
            height={72}
            loading="lazy"
            decoding="async"
            className="block h-full w-[800%] max-w-none"
            style={{ animationDuration: `${reaction.seconds}s` }}
          />
        </div>
      </Mount>
      <div className="mt-3 flex items-start justify-between gap-3">
        <figcaption className="text-[13px] leading-5 text-ink-2">{reaction.caption}</figcaption>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          className="cs-button inline-flex min-h-8 shrink-0 items-center rounded-[10px] border border-hairline-strong bg-surface px-3 text-[13px] font-medium text-ink motion-reduce:hidden"
        >
          {paused ? 'Play' : 'Pause'}
          <span className="sr-only"> the pixel animation</span>
        </button>
      </div>
    </figure>
  )
}
