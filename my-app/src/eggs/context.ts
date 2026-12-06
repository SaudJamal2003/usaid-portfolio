import { createContext, useContext } from 'react'
import type { Egg, EggId } from './registry'

export type EggsState = {
  /** The eggs that count on this device (16). */
  eggs: Egg[]
  found: ReadonlySet<EggId>
  /** Mark an egg found. `anchor` is where the handwritten "found!" appears. */
  markFound: (id: EggId, anchor?: Element | DOMRect | null) => void
  /** Forget every find (the tracker's "Reset progress"). */
  resetFound: () => void
  /** A short message at the foot of the screen, read out to screen readers too. */
  toast: (message: string) => void
  /** The hint wiggle for unfound eggs (a switch in the tracker). */
  hints: boolean
  setHints: (on: boolean) => void
}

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
      hints: false,
      setHints: () => {},
    }
  )
}
