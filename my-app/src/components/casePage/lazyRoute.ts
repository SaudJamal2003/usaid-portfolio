import { createElement, lazy, Suspense, type ComponentType } from 'react'

/* The case study template, loaded as its own chunk when a case study is
   opened, so the home page never downloads it. The build-time render
   (entry-server.tsx) hands over the component directly, so pre-rendered
   pages come out whole. In the browser, main.tsx loads the chunk before
   the app starts on a case study's URL (preloadCaseRoute), so the page
   hydrates over its markup at once, with nothing to wait for; were the
   boundary still waiting when the app first re-rendered, React would swap
   the markup for the empty fallback until the chunk came (CaseRouteSlot
   has the rest). Reached from another page, the template loads lazily. */

type Route = ComponentType<{ slug: string }>

export const loadCaseRoute = () => import('./CaseRoute')

const Lazy = lazy(() => loadCaseRoute().then((m) => ({ default: m.CaseRoute })))

let eager: Route | null = null

/** For the build-time render. */
export function setEagerCaseRoute(route: Route) {
  eager = route
}

/** Load the chunk and use it directly from then on. */
export const preloadCaseRoute = () =>
  loadCaseRoute().then((m) => {
    eager = m.CaseRoute
  })

/** The route. Loaded (the build-time render, or preloaded on a case
    study's own URL): rendered directly, with no Suspense boundary, so the
    page hydrates in the same pass as the rest of the app; a boundary would
    hydrate later, after the app has left its hydrating phase, and the
    header's browser-only parts would no longer match the markup. Not yet
    loaded (reached from another page): lazily, inside a boundary. */
export function CaseRouteSlot(props: { slug: string }) {
  return eager ? createElement(eager, props) : createElement(Suspense, { fallback: null }, createElement(Lazy, props))
}
