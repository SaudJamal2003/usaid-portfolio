/* The handwritten note beside the portrait. It answers the rotating word in
   the headline ("Untangle" -> "messy flows!"), so the two change together.

   Caveat stands in for Usaid's marker hand until his own lettering arrives;
   the arrow is drawn as a single marker stroke. The note is decoration for
   sighted readers: the headline already carries the meaning, so the note is
   hidden from assistive tech rather than read twice. */

type HeroNoteProps = {
  notes: readonly string[]
  index: number
  className?: string
}

export function HeroNote({ notes, index, className = '' }: HeroNoteProps) {
  return (
    <div aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
      <div className="grid -rotate-6">
        {notes.map((note, i) => (
          <p
            key={note}
            data-state={i === index ? 'in' : 'out'}
            className="col-start-1 row-start-1 whitespace-nowrap font-hand text-[clamp(28px,2.6vw,36px)] font-semibold leading-none text-accent-text transition-opacity ease-[var(--ease-settle)] data-[state=in]:opacity-100 data-[state=in]:delay-[120ms] data-[state=in]:duration-[var(--duration-enter)] data-[state=out]:opacity-0 data-[state=out]:duration-[var(--duration-feedback)] motion-reduce:transition-none"
          >
            {note}
          </p>
        ))}
      </div>
      {/* Marker arrow curling down toward the portrait. */}
      <svg viewBox="0 0 64 56" fill="none" className="ms-6 mt-1 h-12 w-14 text-accent-text">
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
