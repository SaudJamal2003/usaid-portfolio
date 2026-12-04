import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { EggsContext, type EggMode, type EggsState } from './context'
import { useClientState } from '../lib/hydration'
import { useKeyShortcut } from './useKeyShortcut'
import { EGGS, type Egg, type EggId } from './registry'

/* Found eggs, saved progress, the "found!" reveal and the toast.

   - Progress persists in localStorage under usaid:eggs:v2 (try/catch:
     without storage it lasts for the page only). The v1 set belonged to the
     old scene; its progress is dropped. The tracker can reset it.
   - On touch screens eggs 13 and 14 (keyboard modes) don't count: 13.
   - Hints: every few seconds one unfound egg in view wiggles (a transform
     only), one at a time. Off with reduced motion, and a switch in the
     tracker (saved).
   - Each find shows a handwritten "found!" beside the egg for a moment and
     is announced to screen readers. Reduced motion shows it without the
     lift and fade. */

const STORAGE_KEY = 'usaid:eggs:v2'
const OLD_KEY = 'usaid:eggs'
const HINTS_KEY = 'usaid:hints'
const WIGGLE_EVERY_MS = 4000
const SHORTCUTS_KEY = 'usaid:shortcuts'
const REVEAL_MS = 1800
const TOAST_MS = 3200

function loadFound(): Set<EggId> {
  try {
    localStorage.removeItem(OLD_KEY)
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return new Set(Array.isArray(raw) ? raw.filter((id) => EGGS.some((e) => e.id === id)) : [])
  } catch {
    return new Set()
  }
}

function saveFound(found: Set<EggId>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...found]))
  } catch {
    /* Storage blocked: progress lasts for this page only. */
  }
}

function loadHints() {
  try {
    return localStorage.getItem(HINTS_KEY) !== 'off'
  } catch {
    return true
  }
}

/* The hint wiggle: one unfound egg on screen at a time, round robin. Only
   the drawn scene objects (they carry .ink-egg, or .scene-body for the sun);
   one that is mid-animation (data-playing) is skipped. Timers, not frames:
   nothing runs on the frame loop. */
function useHintWiggle(on: boolean, found: ReadonlySet<EggId>, counted: readonly Egg[]) {
  const foundRef = useRef(found)
  const countedRef = useRef(counted)
  useLayoutEffect(() => {
    foundRef.current = found
    countedRef.current = counted
  }, [found, counted])
  useEffect(() => {
    if (!on || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let turn = 0
    const tick = () => {
      if (document.hidden) return
      const ids = new Set(countedRef.current.map((e) => e.id))
      const candidates = [...document.querySelectorAll<SVGElement>('.ink-egg[data-egg], .scene-body[data-egg]')].filter((el) => {
        const id = el.dataset.egg as EggId
        if (!ids.has(id) || foundRef.current.has(id) || el.dataset.playing) return false
        const r = el.getBoundingClientRect()
        return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth
      })
      if (!candidates.length) return
      const el = candidates[turn++ % candidates.length]
      el.classList.remove('egg-hint')
      void el.getBoundingClientRect()
      el.classList.add('egg-hint')
      window.setTimeout(() => el.classList.remove('egg-hint'), 900)
    }
    const timer = window.setInterval(tick, WIGGLE_EVERY_MS)
    return () => window.clearInterval(timer)
  }, [on])
}

function loadShortcuts() {
  try {
    return localStorage.getItem(SHORTCUTS_KEY) !== 'off'
  } catch {
    return true
  }
}

/* The two page-wide modes load on first use, not with the page. */
const InspectMode = lazy(() => import('./modes/InspectMode'))
const CritiqueMode = lazy(() => import('./modes/CritiqueMode'))

/* I and C toggle the modes. Desktop only: eggs 13 and 14 need a keyboard
   and a fine pointer. Inside the provider, which useKeyShortcut reads. */
function ModeShortcuts({ mode, setMode }: { mode: EggMode; setMode: (m: EggMode) => void }) {
  useKeyShortcut('i', () => setMode(mode === 'inspect' ? null : 'inspect'))
  useKeyShortcut('c', () => setMode(mode === 'critique' ? null : 'critique'))
  return null
}

const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

type Reveal = { key: number; x: number; y: number }

export function EggsProvider({ children }: { children: ReactNode }) {
  const [found, setFound] = useClientState<Set<EggId>>(new Set(), loadFound)
  const [reveal, setReveal] = useState<Reveal | null>(null)
  const [message, setMessage] = useState('')
  const [announcement, setAnnouncement] = useState('')
  const [touch] = useClientState(false, isTouch)
  const [hints, setHintsState] = useClientState(true, loadHints)
  const [shortcuts, setShortcutsState] = useClientState(true, loadShortcuts)
  const [mode, setModeState] = useState<EggMode>(null)
  const setShortcuts = useCallback((on: boolean) => {
    setShortcutsState(on)
    try {
      localStorage.setItem(SHORTCUTS_KEY, on ? 'on' : 'off')
    } catch {
      /* Lasts for this page only. */
    }
  }, [setShortcutsState])
  const timers = useRef<number[]>([])
  const foundRef = useRef(found)
  useLayoutEffect(() => {
    foundRef.current = found
  }, [found])

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  const setHints = useCallback((on: boolean) => {
    setHintsState(on)
    try {
      localStorage.setItem(HINTS_KEY, on ? 'on' : 'off')
    } catch {
      /* Lasts for this page only. */
    }
  }, [setHintsState])

  const eggs = useMemo(() => EGGS.filter((egg) => !(touch && egg.desktopOnly)), [touch])
  useHintWiggle(hints, found, eggs)

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const markFound = useCallback(
    (id: EggId, anchor?: Element | DOMRect | null) => {
      // Only the first find celebrates; later interactions are just play.
      if (foundRef.current.has(id)) return
      setFound((current) => {
        if (current.has(id)) return current
        const next = new Set(current)
        next.add(id)
        saveFound(next)
        const egg = EGGS.find((e) => e.id === id)
        const counted = eggs.filter((e) => next.has(e.id)).length
        setAnnouncement(`Found: ${egg?.name}. ${counted} of ${eggs.length}.`)
        return next
      })
      const rect = anchor instanceof Element ? anchor.getBoundingClientRect() : anchor
      const x = rect ? rect.right : window.innerWidth / 2
      const y = rect ? rect.top : window.innerHeight / 2
      const key = Date.now()
      setReveal({ key, x, y })
      later(() => setReveal((r) => (r?.key === key ? null : r)), REVEAL_MS)
    },
    [eggs, setFound],
  )

  const resetFound = useCallback(() => {
    const none = new Set<EggId>()
    saveFound(none)
    setFound(none)
    setReveal(null)
    setAnnouncement(`Progress reset. 0 of ${eggs.length}.`)
  }, [eggs.length, setFound])

  const toast = useCallback((text: string) => {
    setMessage(text)
    later(() => setMessage((m) => (m === text ? '' : m)), TOAST_MS)
  }, [])

  // Entering a mode is the find; leaving needs no ceremony.
  const setMode = useCallback(
    (next: EggMode) => {
      setModeState(next)
      if (next) markFound(next)
    },
    [markFound],
  )

  const value: EggsState = { eggs, found, markFound, resetFound, toast, shortcuts, setShortcuts, hints, setHints, mode, setMode }

  return (
    <EggsContext.Provider value={value}>
      {children}

      {!touch && <ModeShortcuts mode={mode} setMode={setMode} />}
      <Suspense fallback={null}>
        {mode === 'inspect' && <InspectMode onExit={() => setMode(null)} />}
        {mode === 'critique' && <CritiqueMode onExit={() => setMode(null)} />}
      </Suspense>

      {reveal && (
        <span
          key={reveal.key}
          aria-hidden="true"
          className="egg-found pointer-events-none fixed z-[var(--z-overlay)] -translate-x-1/2 -rotate-6 font-hand text-[30px] font-semibold leading-none text-accent-text"
          style={{ left: Math.min(window.innerWidth - 60, Math.max(60, reveal.x)), top: Math.max(24, reveal.y - 8) }}
        >
          found!
        </span>
      )}

      {message && (
        <p
          role="status"
          className="fixed bottom-24 left-1/2 z-[var(--z-overlay)] -translate-x-1/2 whitespace-nowrap rounded-[12px] bg-ink px-4 py-2 text-[15px] font-medium text-bg shadow-card"
        >
          {message}
        </p>
      )}

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </EggsContext.Provider>
  )
}
