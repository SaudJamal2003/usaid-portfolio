import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { useClientState } from '../lib/hydration'
import { ModeContext } from './context'
import { markSketchTried, pageMode, savedMode, saveMode, systemTone, toneOf, type SiteMode } from './mode'
import { loadSketch } from './sketchLoader'
import { runModeTransition, type ModeChange } from './transition'

/* The mode, for the app. The inline script in index.html has already put
   it on <html> (data-mode, and its tone on data-theme) before the first
   paint; this reads it from there and owns it from then on. <html> is
   only written when it changes, never on the first render, so hydration
   (which renders light first, like the pre-rendered page) can't flash the
   wrong colours.

   Three modes: light, dark and sketch (paper, by day). The header's sun
   and moon choose light or dark (leaving sketch), the pencil enters
   sketch. */

function applyToPage(mode: SiteMode) {
  const root = document.documentElement
  root.dataset.mode = mode
  root.dataset.theme = toneOf(mode)
}

export function ModeProvider({ children }: { children: ReactNode }) {
  // Pre-rendering, and hydrating, render light, like the snapshot.
  const [mode, setModeState] = useClientState<SiteMode>('light', pageMode)
  const [loading, setLoading] = useState(false)
  const current = useRef(mode)
  useLayoutEffect(() => {
    current.current = mode
  }, [mode])

  // Nothing chosen yet: light or dark follows the system, live.
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      if (savedMode() || current.current === 'sketch') return
      const next = systemTone()
      void runModeTransition('tone', () => {
        applyToPage(next)
        flushSync(() => setModeState(next))
      })
    }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [setModeState])

  const setMode = useCallback(
    async (next: SiteMode) => {
      const from = current.current
      if (next === from) return
      saveMode(next)
      if (next === 'sketch') {
        markSketchTried()
        setLoading(true)
        try {
          await loadSketch()
        } catch {
          // Offline, or the chunk is gone after a deploy: stay put.
          saveMode(from)
          setLoading(false)
          return
        }
        setLoading(false)
      }
      const change: ModeChange = next === 'sketch' ? 'in' : from === 'sketch' ? 'out' : 'tone'
      await runModeTransition(change, () => {
        applyToPage(next)
        flushSync(() => setModeState(next))
      })
    },
    [setModeState],
  )

  return <ModeContext.Provider value={{ mode, tone: toneOf(mode), setMode, loading }}>{children}</ModeContext.Provider>
}
