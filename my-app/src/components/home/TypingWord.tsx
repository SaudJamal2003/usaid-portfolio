/* See useWordRotation.ts for the timing and why it stops after one pass. */

type TypingWordProps = {
  words: readonly string[]
  /** Which word shows; the hero owns the timing so the note can follow it. */
  index: number
}

/**
 * One word of a headline that changes in place. Every word sits stacked in a
 * single grid cell, so the cell is as wide as the widest of them and the
 * headline never reflows. The outgoing word clears in 120ms, then the next
 * settles in, so two words never overlap mid-change. Transform and opacity only.
 */
export function TypingWord({ words, index }: TypingWordProps) {
  return (
    <span data-sky-word className="relative inline-grid align-baseline text-accent-text">
      {/* What assistive tech reads: one stable sentence, not a moving one. */}
      <span className="sr-only">{words[0]}</span>
      {words.map((word, i) => {
        const state = i === index ? 'in' : 'out'
        return (
          <span
            key={word}
            aria-hidden="true"
            data-state={state}
            className="col-start-1 row-start-1 whitespace-nowrap transition-[opacity,transform] ease-[var(--ease-settle)] data-[state=in]:translate-y-0 data-[state=in]:opacity-100 data-[state=in]:delay-[120ms] data-[state=in]:duration-[var(--duration-enter)] data-[state=out]:-translate-y-2 data-[state=out]:opacity-0 data-[state=out]:duration-[var(--duration-feedback)] motion-reduce:transition-none"
          >
            {word}
          </span>
        )
      })}
    </span>
  )
}
