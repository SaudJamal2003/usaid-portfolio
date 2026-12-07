import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { person } from './content/site'
import { setHydrating } from './lib/hydration'
import { loadSketch } from './mode/sketchLoader'
import { saveMode, systemTone } from './mode/mode'
import { isCasePage } from './content/caseStudies'
import { preloadCaseRoute } from './components/casePage/lazyRoute'
import { preloadSecondary } from './pages/lazySecondary'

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

/* The case study template, and About with the older case pages, are their
   own chunks (components/casePage/lazyRoute.ts, pages/lazySecondary.ts): on
   one of their URLs, fetch it now, and start the app once it's here. Failing
   that, the app starts anyway and the page loads lazily. */
const caseSlug = window.location.pathname.match(/^\/work\/([^/]+)\/?$/)?.[1]
const casePage = caseSlug !== undefined && isCasePage(caseSlug)
const secondary = !casePage && /^\/(about|work\/[^/]+)\/?$/.test(window.location.pathname)
const caseReady: Promise<unknown> = (casePage ? preloadCaseRoute() : secondary ? preloadSecondary() : Promise.resolve()).catch(
  () => undefined,
)

/* Elsewhere, fetch that chunk once everything else has loaded. */
if (!secondary) {
  window.addEventListener('load', () => setTimeout(() => void preloadSecondary().catch(() => undefined), 3000), { once: true })
}

const container = document.getElementById('root')!
const prerendered = container.firstElementChild !== null

const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

/* Pre-rendered pages are hydrated: React adopts the server's DOM instead of
   replacing it, so nothing on screen is painted twice (the largest paint
   stays the server's) and the first client render is cheaper. Everything
   that depends on the browser renders the server's value first
   (lib/hydration.ts); App ends the hydrating phase once it has committed. */
function mount() {
  // 404.html is served at any unknown address, so its markup (the header's
  // current item) may not be this address's: render rather than adopt.
  if (!prerendered || container.dataset.notFound !== undefined) {
    createRoot(container).render(app)
    return
  }
  setHydrating(true)
  hydrateRoot(container, app, {
    onRecoverableError: (error) => {
      if (import.meta.env.DEV) console.warn('Hydration mismatch, recovered by rendering on the client:', error)
    },
  })
}

/* "/", "/about", "/work" and "/work/shukar-hai" arrive pre-rendered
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

/* Sketch mode (index.html put data-mode on <html>, from a saved choice or
   ?mode=sketch) renders on the client from the start: its chunk loads
   first, then the app renders over the default snapshot, which stays hidden
   meanwhile (data-sketch-pending). If the chunk can't load, the default
   site is shown instead. */
function bootSketch() {
  const root = document.documentElement
  Promise.all([loadSketch(), caseReady]).then(
    () => createRoot(container).render(app),
    () => {
      const tone = systemTone()
      saveMode(tone)
      root.dataset.mode = tone
      root.dataset.theme = tone
      delete root.dataset.sketchPending
      mount()
    },
  )
}

if (document.documentElement.dataset.mode === 'sketch') {
  bootSketch()
} else if (prerendered) {
  const hero = container.querySelector<HTMLImageElement>('img[fetchpriority="high"]')
  const decoded = hero ? hero.decode().catch(() => undefined) : undefined
  // A CSS mask preloaded in the head for this screen (if any) counts too.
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
  void Promise.race([painted, cap])
    .then(() => caseReady)
    .then(() => requestAnimationFrame(() => setTimeout(mount)))
} else {
  void caseReady.then(mount)
}
