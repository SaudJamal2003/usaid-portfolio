import { useEffect, useRef, useState } from 'react'
import { EggBadge, EggShape } from './EggShape'
import { useEggs } from './context'
import { WEATHER_LABEL } from '../theme/weather'

/* The egg tracker, in sketch mode's header: "0/16", opening a list of the
   eggs under it (in the phone sheet, in the sheet's own flow: `inline`).
   Unfound names are blurred (and hidden from screen readers, which
   hear "Not found yet"), so the list hints at how many there are without
   giving them away. "Show me a hint" reveals one unfound egg's hint at a
   time, in order. A switch for the hint wiggle (unfound eggs in the scene
   wiggle one at a time); the single-key shortcuts' switch is the header's.
   "Reset progress" forgets every find. The eggs that only exist in one
   weather say so beside their (blurred) name, so the total makes sense. */

export function EggTracker({ inline = false }: { inline?: boolean }) {
  const { eggs, found, resetFound, hints, setHints } = useEggs()
  const [confirmReset, setConfirmReset] = useState(false)
  const [open, setOpen] = useState(false)
  const [hint, setHint] = useState<number | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const count = eggs.filter((e) => found.has(e.id)).length
  const unfound = eggs.filter((e) => !found.has(e.id))

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  const nextHint = () => {
    if (unfound.length === 0) return
    setHint((h) => (h === null ? 0 : (h + 1) % unfound.length))
  }
  const hinted = hint !== null ? unfound[hint % Math.max(1, unfound.length)] : undefined

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        // The accessible name starts with the visible "N/16" (WCAG 2.5.3).
        aria-label={`${count}/${eggs.length} Easter eggs found`}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-11 min-w-11 items-center gap-2 rounded-full px-3 text-[15px] font-medium tabular-nums text-ink-2 transition-colors duration-[var(--duration-hover)] hover:text-ink aria-expanded:bg-raised aria-expanded:text-ink"
      >
        <EggShape className="h-[18px] w-[15px]" />
        {count}/{eggs.length}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Easter eggs"
          className={inline ? 'mt-2 rounded-[20px] border border-hairline bg-surface p-5 text-ink' : 'absolute right-0 top-[calc(100%+12px)] z-[var(--z-tracker)] [view-transition-name:egg-list] max-h-[calc(100svh-120px)] w-[300px] overflow-y-auto overscroll-contain rounded-[20px] border border-hairline bg-surface p-5 text-ink shadow-card'}
        >
          <p className="text-[16px] font-semibold leading-6">
            {count} of {eggs.length} found
          </p>
          <ol className="mt-3 flex flex-col gap-1">
            {eggs.map((egg, i) => {
              const isFound = found.has(egg.id)
              return (
                <li key={egg.id} className="flex items-center gap-3 text-[15px] leading-6">
                  <EggBadge n={i + 1} found={isFound} />
                  {isFound ? (
                    <span className="text-ink">{egg.name}</span>
                  ) : (
                    <>
                      <span aria-hidden="true" className="select-none text-ink-2 blur-[5px]">
                        {egg.name}
                      </span>
                      <span className="sr-only">Not found yet</span>
                    </>
                  )}
                  {egg.weather && <span className="ms-auto shrink-0 text-[13px] leading-5 text-ink-2">{WEATHER_LABEL[egg.weather]} only</span>}
                </li>
              )
            })}
          </ol>

          {unfound.length > 0 ? (
            <div className="mt-4 border-t border-hairline pt-4">
              <button
                type="button"
                onClick={nextHint}
                className="inline-flex h-11 items-center rounded-[10px] border border-hairline-strong px-3 text-[15px] font-medium text-ink transition-colors duration-[var(--duration-hover)] hover:bg-raised"
              >
                {hinted ? 'Another hint' : 'Show me a hint'}
              </button>
              {hinted && (
                <p className="mt-3 font-hand text-[22px] leading-7 text-accent-text" aria-live="polite">
                  {hinted.hint}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-4 border-t border-hairline pt-4 font-hand text-[22px] leading-7 text-accent-text">
              All found. Thank you for looking this closely.
            </p>
          )}

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-hairline pt-4">
            <p id="egg-hints" className="text-[15px] font-medium leading-6 text-ink">
              Wiggle unfound eggs
            </p>
            <button
              type="button"
              role="switch"
              aria-checked={hints}
              aria-labelledby="egg-hints"
              onClick={() => setHints(!hints)}
              className="inline-flex h-11 items-center rounded-[10px] border border-hairline-strong px-3 text-[15px] font-medium text-ink transition-colors duration-[var(--duration-hover)] hover:bg-raised"
            >
              {hints ? 'On' : 'Off'}
            </button>
          </div>

          {count > 0 && (
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-hairline pt-4">
              <p className="text-[15px] leading-6 text-ink-2">{confirmReset ? 'Forget all your finds?' : 'Start again'}</p>
              <button
                type="button"
                onClick={() => {
                  if (!confirmReset) return setConfirmReset(true)
                  resetFound()
                  setConfirmReset(false)
                }}
                onBlur={() => setConfirmReset(false)}
                className="inline-flex h-11 items-center rounded-[10px] border border-hairline-strong px-3 text-[15px] font-medium text-ink transition-colors duration-[var(--duration-hover)] hover:bg-raised"
              >
                {confirmReset ? 'Yes, reset' : 'Reset progress'}
              </button>
            </div>
          )}

        </div>
      )}
    </div>
  )
}
