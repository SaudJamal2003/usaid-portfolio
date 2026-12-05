import { createContext, useContext } from 'react'
import type { Weather } from '../theme/weather'

/* The header's tools, in every mode (ToolsProvider has the doc). */

export type Tool = 'inspect' | 'critique' | null

export type ToolsState = {
  /** Clear, monsoon or haze: drawn by whichever scene is showing. */
  weather: Weather
  setWeather: (weather: Weather) => void
  /** Inspect or Critique, at most one at a time. */
  tool: Tool
  setTool: (tool: Tool) => void
  /** Single-key shortcuts (N, W, I, C), with their off switch (WCAG 2.1.4). */
  shortcuts: boolean
  setShortcuts: (on: boolean) => void
}

export const ToolsContext = createContext<ToolsState>({
  weather: 'clear',
  setWeather: () => {},
  tool: null,
  setTool: () => {},
  shortcuts: false,
  setShortcuts: () => {},
})

export function useTools() {
  return useContext(ToolsContext)
}
