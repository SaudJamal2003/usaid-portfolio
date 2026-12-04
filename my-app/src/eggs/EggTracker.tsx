import { useEffect, useRef, useState } from 'react'
import { EggBadge, EggShape } from './EggShape'
import { useEggs } from './context'

/* The egg tracker, top right of every page: "0/15", opening a list of the
   eggs. Unfound names are blurred (and hidden from screen readers, which
   hear "Not found yet"), so the list hints at how many there are without
   giving them away. "Show me a hint" reveals one unfound egg's hint at a
   time, in order. Switches: the hint wiggle (unfound eggs in the scene
   wiggle one at a time) and the single-key shortcuts (WCAG 2.1.4). "Reset
   progress" forgets every find. */

/* Shown on screens with a keyboard. */
const SHORTCUTS = [
  { key: 'N', what: 'Day and night' },
  { key: 'W', what: 'Weather' },
  { key: 'I', what: 'Inspect mode' },
  { key: 'C', what: 'Critique mode' },
]

export function EggTracker() {
  const { eggs, found, resetFound, shortcuts, setShortcuts, hints, setHints } = useEggs()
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
        // The accessible name starts with the visible "N/15" (WCAG 2.5.3).
        aria-label={`${count}/${eggs.length} Easter eggs found`}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-11 items-center gap-2 rounded-[12px] px-3 text-[16px] font-medium tabular-nums underline-offset-4 hover:underline"
      >
        <EggShape className="h-[18px] w-[15px]" />
        {count}/{eggs.length}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Easter eggs"
          className="absolute right-0 top-[calc(100%+8px)] z-[var(--z-tracker)] [view-transition-name:egg-list] max-h-[calc(100svh-96px)] w-[300px] overflow-y-auto overscroll-contain rounded-[20px] border border-hairline bg-surface p-5 text-ink shadow-card"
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
                </li>
              )
            })}
          </ol>

          {unfound.length > 0 ? (
            <div className="mt-4 border-t border-hairline pt-4">
              <button
                type="button"
                onClick={nextHint}
                className="inline-flex h-10 items-center rounded-[10px] border border-hairline-strong px-3 text-[15px] font-medium text-ink transition-colors duration-[var(--duration-hover)] hover:bg-raised"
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
              className="inline-flex h-10 items-center rounded-[10px] border border-hairline-strong px-3 text-[15px] font-medium text-ink transition-colors duration-[var(--duration-hover)] hover:bg-raised"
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
                className="inline-flex h-10 items-center rounded-[10px] border border-hairline-strong px-3 text-[15px] font-medium text-ink transition-colors duration-[var(--duration-hover)] hover:bg-raised"
              >
                {confirmReset ? 'Yes, reset' : 'Reset progress'}
              </button>
            </div>
          )}

          <div className="mt-4 border-t border-hairline pt-4 [@media(pointer:coarse)]:hidden">
            <div className="flex items-center justify-between gap-3">
              <p id="egg-shortcuts" className="text-[15px] font-medium leading-6 text-ink">
                Keyboard shortcuts
              </p>
              <button
                type="button"
                role="switch"
                aria-checked={shortcuts}
                aria-labelledby="egg-shortcuts"
                onClick={() => setShortcuts(!shortcuts)}
                className="inline-flex h-10 items-center rounded-[10px] border border-hairline-strong px-3 text-[15px] font-medium text-ink transition-colors duration-[var(--duration-hover)] hover:bg-raised"
              >
                {shortcuts ? 'On' : 'Off'}
              </button>
            </div>
            <dl className={`mt-2 flex flex-col gap-1 text-[15px] leading-6 ${shortcuts ? 'text-ink-2' : 'text-ink-3'}`}>
              {SHORTCUTS.map((s) => (
                <div key={s.key} className="flex items-baseline gap-3">
                  <dt>
                    <kbd className="inline-grid h-6 min-w-6 place-items-center rounded-[6px] border border-hairline-strong px-1.5 font-sans text-[13px] font-semibold text-ink">
                      {s.key}
                    </kbd>
                  </dt>
                  <dd>{s.what}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  )
}
