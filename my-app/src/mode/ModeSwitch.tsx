import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Moon, Pencil, Sun, type LucideIcon } from 'lucide-react'
import { ChromeButton } from '../components/layout/ChromeButton'
import { useClientState } from '../lib/hydration'
import { useMode } from './context'
import { sketchTried, type SiteMode } from './mode'

/* The header's three-way mode switch: sun (light), moon (dark), pencil
   (sketch). One radio group: Tab lands on the current mode, the arrow keys
   move and choose, N swaps light and dark (tools/ToolsProvider).

   Until sketch mode has been tried once, the pencil wiggles every 8 s and a
   handwritten note hangs under it with a small arrow (default modes only,
   near the top of the page). Both stop for good once sketch is used
   (mode.ts, SKETCH_TRIED_KEY). No wiggle with reduced motion (index.css). */

const OPTIONS: { mode: SiteMode; label: string; Icon: LucideIcon; shortcut?: string }[] = [
  { mode: 'light', label: 'Light', Icon: Sun, shortcut: 'N' },
  { mode: 'dark', label: 'Dark', Icon: Moon, shortcut: 'N' },
  { mode: 'sketch', label: 'Sketch', Icon: Pencil },
]

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

export function ModeSwitch({ hint = false }: { hint?: boolean }) {
  const { mode, setMode, loading } = useMode()
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  // The server can't know; the wiggle starts after hydration.
  const [untried] = useClientState(false, () => !sketchTried())

  const onKeyDown = (e: KeyboardEvent) => {
    const at = OPTIONS.findIndex((o) => o.mode === mode)
    let next: number
    if (e.key in STEP) next = (at + STEP[e.key] + OPTIONS.length) % OPTIONS.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = OPTIONS.length - 1
    else return
    e.preventDefault()
    buttons.current[next]?.focus()
    void setMode(OPTIONS[next].mode)
  }

  return (
    <div role="radiogroup" aria-label="Display mode" className="relative flex shrink-0 items-center" onKeyDown={onKeyDown}>
      {OPTIONS.map(({ mode: option, label, Icon, shortcut }, k) => {
        const on = mode === option
        const pencil = option === 'sketch'
        return (
          <ChromeButton
            key={option}
            ref={(el) => {
              buttons.current[k] = el
            }}
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            label={label}
            shortcut={shortcut}
            data-mode-option={option}
            aria-busy={(pencil && loading) || undefined}
            className={pencil ? 'mode-pencil !text-accent-text hover:bg-accent-tint aria-checked:!bg-ink aria-checked:!text-bg' : ''}
            {...(pencil && untried && !on && { 'data-wiggle': '' })}
            onClick={() => void setMode(option)}
          >
            <Icon size={pencil ? 17 : 18} strokeWidth={pencil ? 2.25 : 2} aria-hidden="true" />
          </ChromeButton>
        )
      })}
      {hint && <SketchHint />}
    </div>
  )
}

/** "psst, try the sketch mode", hanging under the pencil with a small
    arrow up to it. From 3 s after load, near the top of the page, until
    sketch has been tried; never in sketch itself. */
function SketchHint() {
  const { mode } = useMode()
  const [untried] = useClientState(false, () => !sketchTried())
  const show = useNoteTiming(untried && mode !== 'sketch')
  if (!show) return null
  return (
    // A nudge for sighted visitors; the pencil's own name says the rest.
    // A zero-width anchor at the pencil's centre: the arrow points up from
    // it, the note hangs under it (centred; on phones, its right end tucked
    // in so it stays on screen).
    <span aria-hidden="true" className="sketch-hint pointer-events-none absolute left-[calc(100%-22px)] top-[calc(100%+10px)] w-0">
      <svg width="22" height="26" viewBox="0 0 22 26" className="absolute left-0 top-0 -translate-x-1/2 text-ink" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 24C6 18 6 10 11 3" />
        <path d="M11 3l-5 4M11 3l3 5" />
      </svg>
      <span className="absolute right-[-56px] top-[30px] whitespace-nowrap rounded-[10px] bg-surface px-2.5 pb-1.5 pt-1 font-hand text-[22px] leading-none text-ink shadow-[var(--shadow-soft)] md:right-auto md:left-0 md:-translate-x-1/2">
        psst, try the sketch mode
      </span>
    </span>
  )
}

/** The note shows from 3 s after load while the page is near its top. */
function useNoteTiming(enabled: boolean) {
  const [due, setDue] = useState(false)
  const [atTop, setAtTop] = useState(true)
  useEffect(() => {
    if (!enabled) return
    // 3 s after the page loaded, not after the app took over, and only once
    // the note's handwriting is loaded: it would resize the note as it arrived.
    const show = () => setDue(true)
    const timer = window.setTimeout(() => {
      if (document.fonts?.load) void document.fonts.load('22px Caveat').then(show, show)
      else show()
    }, Math.max(0, 3000 - performance.now()))
    const onScroll = () => setAtTop(window.scrollY < 80)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [enabled])
  return enabled && due && atTop
}
