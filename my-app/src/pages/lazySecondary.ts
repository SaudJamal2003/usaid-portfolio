import { createElement, lazy, Suspense, type ComponentType } from 'react'

/* The same arrangement as the case study template's chunk
   (components/casePage/lazyRoute.ts): the build-time render takes the
   component directly, main.tsx loads it before hydrating one of these pages,
   and elsewhere it is fetched once the page is idle, so following a link
   here doesn't blank the screen. */

type Route = ComponentType<{ path: string }>

const load = () => import('./secondary')
const Lazy = lazy(() => load().then((m) => ({ default: m.Secondary })))

let eager: Route | null = null

/** For the build-time render. */
export function setEagerSecondary(route: Route) {
  eager = route
}

/** Load the chunk and use it directly from then on. */
export const preloadSecondary = () =>
  load().then((m) => {
    eager = m.Secondary
  })

export function SecondarySlot(props: { path: string }) {
  return eager ? createElement(eager, props) : createElement(Suspense, { fallback: null }, createElement(Lazy, props))
}
