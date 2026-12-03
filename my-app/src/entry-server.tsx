import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App.tsx'
import { setServerPath } from './router'

/* Build-time render for scripts/prerender.mjs: the markup of one route,
   before any browser state (clock, storage, screen) is known. */
export function render(path: string) {
  setServerPath(path)
  return renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
