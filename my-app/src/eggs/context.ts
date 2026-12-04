import { createContext, useContext } from 'react'
import type { Egg, EggId } from './registry'

export type EggsState = {
  /** The eggs that count on this device (15; 13 on touch screens). */
  eggs: Egg[]
  found: ReadonlySet<EggId>
  /** Mark an egg found. `anchor` is where the handwritten "found!" appears. */
  markFound: (id: EggId, anchor?: Element | DOMRect | null) => void
  /** Forget every find (the tracker's "Reset progress"). */
  resetFound: () => void
  /** A short message above the dock, read out to screen readers too. */
  toast: (message: string) => void
  /** Single-key shortcuts (N, and later I and C). They can be turned off in
      the tracker, for speech input and anyone who types by accident
      (WCAG 2.1.4). */
  shortcuts: boolean
  setShortcuts: (on: boolean) => void
  /** The hint wiggle for unfound eggs (a switch in the tracker). */
  hints: boolean
  setHints: (on: boolean) => void
  /** Eggs 13 and 14: a page-wide mode, at most one at a time. */
  mode: EggMode
  setMode: (mode: EggMode) => void
}

export type EggMode = 'inspect' | 'critique' | null

export const EggsContext = createContext<EggsState | null>(null)

/** Safe outside the provider: eggs simply don't count there. */
export function useEggs(): EggsState {
  return (
    useContext(EggsContext) ?? {
      eggs: [],
      found: new Set(),
      markFound: () => {},
      resetFound: () => {},
      toast: () => {},
      shortcuts: false,
      setShortcuts: () => {},
      hints: false,
      setHints: () => {},
      mode: null,
      setMode: () => {},
    }
  )
}
