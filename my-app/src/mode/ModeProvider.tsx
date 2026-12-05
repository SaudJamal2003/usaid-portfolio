import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { useClientState } from '../lib/hydration'
import { ModeContext } from './context'
import { markSketchTried, pageMode, pageTone, savedMode, savedSketchTone, saveMode, systemTone, type SiteMode, type Tone } from './mode'
import { loadSketch } from './sketchLoader'
import { runModeTransition, type ModeChange } from './transition'

/* The mode and the tone, for the app. The inline script in index.html has
   already put them on <html> (data-mode, data-theme) before the first
   paint; this reads them from there and owns them from then on. <html> is
   only written when they change, never on the first render, so hydration
   (which renders light first, like the pre-rendered page) can't flash the
   wrong colours.

   The tone is one for every mode: light and dark are themselves, sketch
   carries its own (its day or night scene). The dock's sun and moon set
   it, the pencil turns sketch on and off. */

function applyToPage(mode: SiteMode, tone: Tone) {
  const root = document.documentElement
  root.dataset.mode = mode
  root.dataset.theme = tone
}

export function ModeProvider({ children }: { children: ReactNode }) {
  // Pre-rendering, and hydrating, render light, like the snapshot.
  const [mode, setModeState] = useClientState<SiteMode>('light', pageMode)
  const [sketchTone, setSketchTone] = useClientState<Tone>('light', pageTone)
  const [loading, setLoading] = useState(false)
  const tone: Tone = mode === 'sketch' ? sketchTone : mode
  const current = useRef({ mode, tone })
  useLayoutEffect(() => {
    current.current = { mode, tone }
  }, [mode, tone])

  // No tone chosen yet: every mode follows the system, live.
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      const { mode: now } = current.current
      if (now === 'sketch' ? savedSketchTone() : savedMode()) return
      const next = systemTone()
      void runModeTransition('tone', () => {
        applyToPage(now === 'sketch' ? 'sketch' : next, next)
        flushSync(() => (now === 'sketch' ? setSketchTone(next) : setModeState(next)))
      })
    }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [setModeState, setSketchTone])

  const setMode = useCallback(
    async (next: SiteMode) => {
      const { mode: from, tone: fromTone } = current.current
      if (next === from) return
      if (next === 'sketch') {
        // Sketch opens in the tone the page is in.
        saveMode('sketch', fromTone)
        markSketchTried()
        setLoading(true)
        try {
          await loadSketch()
        } catch {
          // Offline, or the chunk is gone after a deploy: stay put.
          saveMode(from, fromTone)
          setLoading(false)
          return
        }
        setLoading(false)
      } else saveMode(next)
      const change: ModeChange = next === 'sketch' ? 'in' : from === 'sketch' ? 'out' : 'tone'
      const nextTone = next === 'sketch' ? fromTone : next
      await runModeTransition(change, () => {
        applyToPage(next, nextTone)
        flushSync(() => {
          if (next === 'sketch') setSketchTone(fromTone)
          setModeState(next)
        })
      })
    },
    [setModeState, setSketchTone],
  )

  const setTone = useCallback(
    async (next: Tone) => {
      const { mode: now, tone: was } = current.current
      if (now !== 'sketch') return setMode(next)
      if (next === was) return
      saveMode('sketch', next)
      await runModeTransition('tone', () => {
        applyToPage('sketch', next)
        flushSync(() => setSketchTone(next))
      })
    },
    [setMode, setSketchTone],
  )

  const setSketch = useCallback((on: boolean) => setMode(on ? 'sketch' : current.current.tone), [setMode])

  return <ModeContext.Provider value={{ mode, tone, setMode, setTone, setSketch, loading }}>{children}</ModeContext.Provider>
}
