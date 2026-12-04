import { useEffect, useState } from 'react'
import { Moon, Pencil, Sun, type LucideIcon } from 'lucide-react'
import { useClientState } from '../lib/hydration'
import { useMode } from './context'
import { sketchTried, type SiteMode } from './mode'

/* The three-way switch: sun (light), moon (dark), pencil (sketch). Sun and
   moon sit together as a pair; the pencil stands apart behind a hairline, in
   a dashed, hand-drawn ring and the accent, because it is a different kind
   of switch: a whole other site, not a colour scheme.

   Until sketch mode has been tried once, the pencil wiggles every 8 s and
   (with `hint`) a handwritten note points at it 3 s after load. Both stop
   for good once it is used (mode.ts, SKETCH_TRIED_KEY). No wiggle with
   reduced motion (index.css). */

const OPTIONS: { mode: SiteMode; label: string; Icon: LucideIcon }[] = [
  { mode: 'light', label: 'Light mode', Icon: Sun },
  { mode: 'dark', label: 'Dark mode', Icon: Moon },
]

const BUTTON =
  'relative grid size-9 place-items-center rounded-full text-ink-2 transition-[background-color,color] duration-[var(--duration-hover)] hover:text-ink aria-pressed:bg-raised aria-pressed:text-ink'

export function ModeSwitch({ hint = false }: { hint?: boolean }) {
  const { mode, setMode, loading } = useMode()
  // The server can't know; the hint and the wiggle start after hydration.
  const [untried] = useClientState(false, () => !sketchTried())
  const nudging = untried && mode !== 'sketch'
  const showNote = useNoteTiming(hint && nudging)

  return (
    <div role="group" aria-label="Site mode" className="relative flex items-center gap-0.5">
      {OPTIONS.map(({ mode: option, label, Icon }) => (
        <button
          key={option}
          type="button"
          aria-pressed={mode === option}
          aria-label={label}
          title={label}
          className={BUTTON}
          onClick={() => void setMode(option)}
        >
          <Icon size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      ))}
      <span aria-hidden="true" className="mx-1 h-5 w-px bg-hairline-strong" />
      <button
        type="button"
        aria-pressed={mode === 'sketch'}
        aria-label="Sketch mode"
        title="Sketch mode"
        aria-busy={loading || undefined}
        className="mode-pencil grid size-9 place-items-center rounded-full text-accent-text transition-[background-color,color] duration-[var(--duration-hover)] hover:bg-accent-tint aria-pressed:bg-ink aria-pressed:text-bg"
        {...(nudging && { 'data-wiggle': '' })}
        onClick={() => void setMode('sketch')}
      >
        <Pencil size={17} strokeWidth={2.25} aria-hidden="true" />
      </button>
      {showNote && (
        // A nudge for sighted visitors; the button's own name says the rest.
        <span aria-hidden="true" className="sketch-hint pointer-events-none absolute bottom-full right-1 mb-1 flex items-end">
          <span className="mb-5 whitespace-nowrap rounded-[10px] bg-surface px-2.5 pb-1.5 pt-1 font-hand text-[22px] leading-none text-ink shadow-[var(--shadow-soft)]">psst, try the sketch mode</span>
          <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0 text-ink" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 6C16 5 25 14 26 31" />
            <path d="M20 25l6 7 5-8" />
          </svg>
        </span>
      )}
    </div>
  )
}

/** The note shows from 3 s after load while the page is near its top. */
function useNoteTiming(enabled: boolean) {
  const [due, setDue] = useState(false)
  const [atTop, setAtTop] = useState(true)
  useEffect(() => {
    if (!enabled) return
    // 3 s after the page loaded, not after the app took over.
    const timer = window.setTimeout(() => setDue(true), Math.max(0, 3000 - performance.now()))
    const onScroll = () => setAtTop(window.scrollY < 120)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [enabled])
  return enabled && due && atTop
}
