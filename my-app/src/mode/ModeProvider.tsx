import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { useClientState } from '../lib/hydration'
import { ModeContext } from './context'
import { carryToneIntoSketch, markSketchTried, pageMode, savedMode, saveMode, systemTone, type SiteMode } from './mode'
import { loadSketch } from './sketchLoader'
import { runModeTransition, type ModeChange } from './transition'

/* The mode, for the app. The inline script in index.html has already put it
   on <html> before the first paint; this reads it from there and owns it
   from then on. <html> is only written when the mode changes, never on the
   first render, so hydration (which renders light first, like the
   pre-rendered page) can't flash the wrong colours.

   In light and dark, data-theme follows the mode. In sketch, sketch mode's
   own ThemeProvider sets data-theme (its day or night scene). */

function applyToPage(mode: SiteMode) {
  const root = document.documentElement
  root.dataset.mode = mode
  if (mode !== 'sketch') root.dataset.theme = mode
}

export function ModeProvider({ children }: { children: ReactNode }) {
  // Pre-rendering, and hydrating, render light, like the snapshot.
  const [mode, setModeState] = useClientState<SiteMode>('light', pageMode)
  const [loading, setLoading] = useState(false)
  const current = useRef(mode)
  useLayoutEffect(() => {
    current.current = mode
  }, [mode])

  // No choice made yet: light and dark follow the system, live.
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      if (savedMode() || current.current === 'sketch') return
      const tone = systemTone()
      void runModeTransition('tone', () => {
        applyToPage(tone)
        flushSync(() => setModeState(tone))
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
        if (from !== 'sketch') carryToneIntoSketch(from)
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

  return <ModeContext.Provider value={{ mode, setMode, loading }}>{children}</ModeContext.Provider>
}
