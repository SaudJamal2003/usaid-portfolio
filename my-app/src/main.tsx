import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { person } from './content/site'

/* Lets CSS keep script-only states (hidden-until-hovered UI and the like)
   behind `.js`, so the page reads fully with scripting off. (The inline
   script in index.html sets it too, before the first paint.) */
document.documentElement.classList.add('js')

/* The bonus egg from the brief: a note for whoever opens the console. */
console.log(
  `%cReading the source?%c Usaid would like to hear what you found: ${person.email}`,
  'font-weight: 600',
  'font-weight: 400',
)

const container = document.getElementById('root')!

function mount() {
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

/* "/", "/about" and "/work/shukar-hai" arrive pre-rendered
   (scripts/prerender.mjs). Rendering the app is one long task, and
   everything it starts (images, chunks) competes for a slow phone's
   bandwidth, so it waits until the snapshot has painted: the first
   contentful paint has happened and the hero image (and the engraving's
   mask, on the home page) has decoded (and had a frame to show). Capped at 1.5 s, so a slow image
   never holds the page. */
function firstPaint() {
  return new Promise<void>((resolve) => {
    if (performance.getEntriesByName('first-contentful-paint').length) return resolve()
    try {
      const observer = new PerformanceObserver(() => {
        observer.disconnect()
        resolve()
      })
      observer.observe({ type: 'paint', buffered: true })
    } catch {
      resolve()
    }
  })
}

const prerendered = container.firstElementChild !== null
if (prerendered) {
  const hero = container.querySelector<HTMLImageElement>('img[fetchpriority="high"]')
  const decoded = hero ? hero.decode().catch(() => undefined) : undefined
  // The home page's largest paint is the engraving, a CSS mask preloaded in
  // the head (scripts/prerender.mjs): wait for the copy this screen uses.
  const masks = [...document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="image"][crossorigin]')]
    .filter((link) => !link.media || window.matchMedia(link.media).matches)
    .map((link) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.src = link.href
      return img.decode().catch(() => undefined)
    })
  const painted = Promise.all([firstPaint(), decoded, ...masks])
  const cap = new Promise((resolve) => setTimeout(resolve, 1500))
  void Promise.race([painted, cap]).then(() => requestAnimationFrame(() => setTimeout(mount)))
} else {
  mount()
}
