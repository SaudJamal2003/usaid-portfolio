import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

/* Lets CSS keep script-only states (hidden-until-hovered UI and the like)
   behind `.js`, so the page reads fully with scripting off. */
document.documentElement.classList.add('js')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
