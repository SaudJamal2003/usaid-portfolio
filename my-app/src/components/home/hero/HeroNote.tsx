import { useState } from 'react'
import { useEggs } from '../../../eggs/context'

/* The handwritten note beside the portrait. It answers the rotating word in
   the headline ("Untangle" -> "messy flows!"), so the two change together.

   Egg 12: click (or Enter) to rewrite it. Each press cycles "problem!",
   "solution!", "shipped!", taking over from the word-linked note.

   Caveat stands in for Usaid's marker hand until his own lettering arrives;
   the arrow is a single marker stroke and is decoration only. */

const REWRITES = ['problem!', 'solution!', 'shipped!']

type HeroNoteProps = {
  notes: readonly string[]
  index: number
  className?: string
}

export function HeroNote({ notes, index, className = '' }: HeroNoteProps) {
  const { markFound } = useEggs()
  const [rewrite, setRewrite] = useState<number | null>(null)
  const all = [...notes, ...REWRITES]
  const shown = rewrite === null ? index : notes.length + rewrite

  return (
    <div className={`pointer-events-none select-none ${className}`}>
      <button
        type="button"
        data-egg="note"
        aria-label={`Usaid's note says "${all[shown]}". Rewrite it`}
        onClick={(e) => {
          setRewrite((r) => (r === null ? 0 : (r + 1) % REWRITES.length))
          markFound('note', e.currentTarget)
        }}
        className="pointer-events-auto grid -rotate-6 cursor-pointer rounded-[8px] text-left"
      >
        {all.map((note, i) => (
          <span
            key={note}
            aria-hidden="true"
            data-state={i === shown ? 'in' : 'out'}
            className="col-start-1 row-start-1 whitespace-nowrap font-hand text-[clamp(28px,2.6vw,36px)] font-semibold leading-none text-accent-text transition-opacity ease-[var(--ease-settle)] data-[state=in]:opacity-100 data-[state=in]:delay-[120ms] data-[state=in]:duration-[var(--duration-enter)] data-[state=out]:opacity-0 data-[state=out]:duration-[var(--duration-feedback)] motion-reduce:transition-none"
          >
            {note}
          </span>
        ))}
      </button>
      {/* Marker arrow curling down toward the portrait. */}
      <svg viewBox="0 0 64 56" fill="none" aria-hidden="true" className="ms-6 mt-1 h-12 w-14 text-accent-text">
        <path
          d="M6 4c4 14 14 28 34 36m0 0-12 1m12-1-5-11"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}
