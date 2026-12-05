import { createContext, useContext } from 'react'
import type { SiteMode, Tone } from './mode'

export type ModeState = {
  mode: SiteMode
  /** Light or dark: the mode's tone (sketch is light, paper by day). */
  tone: Tone
  /** Switch modes, with the transition. Resolves once the new mode shows. */
  setMode: (mode: SiteMode) => Promise<void>
  /** True while the sketch chunk downloads after the pencil was pressed. */
  loading: boolean
}

export const ModeContext = createContext<ModeState>({
  mode: 'light',
  tone: 'light',
  setMode: async () => undefined,
  loading: false,
})

export function useMode() {
  return useContext(ModeContext)
}
