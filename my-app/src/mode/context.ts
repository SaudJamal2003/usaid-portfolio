import { createContext, useContext } from 'react'
import type { SiteMode, Tone } from './mode'

export type ModeState = {
  mode: SiteMode
  /** Light or dark, the same in every mode (sketch: day or night). */
  tone: Tone
  /** Switch modes, with the transition. Resolves once the new mode shows. */
  setMode: (mode: SiteMode) => Promise<void>
  /** The sun and moon: the tone, staying in sketch if it is on. */
  setTone: (tone: Tone) => Promise<void>
  /** The pencil: sketch on, or off back to the tone. */
  setSketch: (on: boolean) => Promise<void>
  /** True while the sketch chunk downloads after the pencil was pressed. */
  loading: boolean
}

export const ModeContext = createContext<ModeState>({
  mode: 'light',
  tone: 'light',
  setMode: async () => undefined,
  setTone: async () => undefined,
  setSketch: async () => undefined,
  loading: false,
})

export function useMode() {
  return useContext(ModeContext)
}
