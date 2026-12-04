import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { EggsContext, type EggMode, type EggsState } from './context'
import { useKeyShortcut } from './useKeyShortcut'
import { EGGS, type EggId } from './registry'
import { useCompact } from '../scene/layout'

/* Found eggs, saved progress, the "found!" reveal and the toast.

   - Progress persists in localStorage under usaid:eggs (try/catch: without
     storage it lasts for the page only). The tracker can reset it.
   - On touch screens eggs 13 and 14 (keyboard modes) don't count, and in
     the compact phone scene neither does cricket: 12 on a phone.
   - Each find shows a handwritten "found!" beside the egg for a moment and
     is announced to screen readers. Reduced motion shows it without the
     lift and fade. */

const STORAGE_KEY = 'usaid:eggs'
const SHORTCUTS_KEY = 'usaid:shortcuts'
const REVEAL_MS = 1800
const TOAST_MS = 3200

function loadFound(): Set<EggId> {
  try {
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
  const [found, setFound] = useState<Set<EggId>>(loadFound)
  const [reveal, setReveal] = useState<Reveal | null>(null)
  const [message, setMessage] = useState('')
  const [announcement, setAnnouncement] = useState('')
  const [touch] = useState(isTouch)
  const compact = useCompact()
  const [shortcuts, setShortcutsState] = useState(loadShortcuts)
  const [mode, setModeState] = useState<EggMode>(null)
  const setShortcuts = useCallback((on: boolean) => {
    setShortcutsState(on)
    try {
      localStorage.setItem(SHORTCUTS_KEY, on ? 'on' : 'off')
    } catch {
      /* Lasts for this page only. */
    }
  }, [])
  const timers = useRef<number[]>([])
  const foundRef = useRef(found)
  useLayoutEffect(() => {
    foundRef.current = found
  }, [found])

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  const eggs = useMemo(
    () => EGGS.filter((egg) => !(touch && egg.desktopOnly) && !(compact && egg.wideOnly)),
    [touch, compact],
  )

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
    [eggs],
  )

  const resetFound = useCallback(() => {
    const none = new Set<EggId>()
    saveFound(none)
    setFound(none)
    setReveal(null)
    setAnnouncement(`Progress reset. 0 of ${eggs.length}.`)
  }, [eggs.length])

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

  const value: EggsState = { eggs, found, markFound, resetFound, toast, shortcuts, setShortcuts, mode, setMode }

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
