/* Smooth scrolling for the whole site: one Lenis instance, the page's only
   scroll animation.

   - It is ticked by the shared frame loop (lib/frameLoop.ts), ahead of
     everything that reads the scroll position in the same frame, and only
     while it is moving.
   - The wheel and trackpad are smoothed; touch keeps the system's own
     momentum, and the keyboard keeps the browser's own scrolling.
   - In-page links glide (1.0 to 1.4 s, by distance) and take focus with
     them; the footer's Back to top takes 1.4 s and ends with focus at the
     top of the page.
   - Modals hold it (lockScroll).
   - With reduced motion there is no Lenis, and every scroll is immediate.

   Lenis is fetched after the app has started, so it costs the first paint
   nothing; until then the browser scrolls as it always did. */

import type Lenis from 'lenis'
import { addFrameTask } from './frameLoop'

let lenis: Lenis | null = null
let locks = 0
let skip = false

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
/** 1.0 s for a short hop, 1.4 s from 4000px up. */
const durationFor = (distance: number) => 1 + 0.4 * Math.min(1, distance / 4000)
const TOP_SECONDS = 1.4
const SCROLL_KEYS = new Set(['Home', 'End', 'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', ' '])

/** The instance, for the parked carousel; null with reduced motion. */
export const currentLenis = () => lenis

/** Holds the page still (a modal is open). Returns the release. */
export function lockScroll() {
  locks++
  lenis?.stop()
  let released = false
  return () => {
    if (released) return
    released = true
    if (--locks === 0) lenis?.start()
  }
}

/** Where the page has to be for `el` to sit at the top, less its
    scroll-margin, as the browser's own anchor scroll would put it. */
function topOf(el: Element) {
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
  const max = document.documentElement.scrollHeight - window.innerHeight
  return Math.min(max, Math.max(0, el.getBoundingClientRect().top + window.scrollY - margin))
}

/** At once: a route change, or going back to where a page was left. */
export function jumpTo(top: number) {
  if (!lenis) return window.scrollTo({ top })
  // The new page's height, before Lenis's own (debounced) measure of it.
  lenis.resize()
  lenis.scrollTo(top, { immediate: true, force: true })
}

function glide(top: number, seconds: number, done?: () => void) {
  if (!lenis) return
  lenis.resize()
  lenis.scrollTo(top, { duration: seconds, easing: easeInOut, force: true, onComplete: done })
}

export function scrollToElement(el: Element) {
  if (!lenis) return jumpTo(topOf(el))
  const top = topOf(el)
  glide(top, durationFor(Math.abs(top - window.scrollY)), () => {
    // Something above loaded or closed on the way: finish the job.
    const now = topOf(el)
    if (Math.abs(window.scrollY - now) > 4) glide(now, 0.4)
  })
}

/** Focus, without scrolling, on something that is not a control: it takes
    tabindex -1 for as long as it has focus, and no ring (index.css). */
function focusQuietly(el: HTMLElement) {
  if (!el.hasAttribute('tabindex')) {
    el.setAttribute('tabindex', '-1')
    el.setAttribute('data-scroll-focus', '')
    el.addEventListener(
      'blur',
      () => {
        el.removeAttribute('tabindex')
        el.removeAttribute('data-scroll-focus')
      },
      { once: true },
    )
  }
  el.focus({ preventScroll: true })
}

/** Back to the top, then focus there: the next Tab starts the page again. */
function toTop() {
  const done = () => {
    const root = document.getElementById('root')
    if (root) focusQuietly(root)
  }
  if (lenis) return glide(0, TOP_SECONDS, done)
  window.scrollTo({ top: 0 })
  done()
}

/** True once after an in-page link has put its #hash in the address: the
    scroll for it is already under way (App.tsx). */
export function takeAnchorSkip() {
  const was = skip
  skip = false
  return was
}

/* In-page links the router left to the browser (a bare #anchor on this
   page): the same address change, but the page glides there. */
function onClick(e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
  if (!link || link.target === '_blank' || link.hasAttribute('download')) return
  const url = new URL(link.href, window.location.href)
  if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search || !url.hash) return

  if (link.hasAttribute('data-back-to-top')) {
    e.preventDefault()
    toTop()
    return
  }
  if (!lenis) return
  const target = document.getElementById(decodeURIComponent(url.hash.slice(1)))
  if (!target) return
  e.preventDefault()
  if (url.hash !== location.hash) {
    history.replaceState({ ...history.state, scrollY: window.scrollY }, '')
    history.pushState(null, '', url.hash)
    skip = true
    window.dispatchEvent(new PopStateEvent('popstate'))
  }
  // After the click has finished: a menu it was in has closed by then.
  window.setTimeout(() => {
    scrollToElement(target)
    focusQuietly(target)
  })
}

/* A scroll key during a glide takes over from it. */
function onKey(e: KeyboardEvent) {
  if (lenis?.isScrolling === 'smooth' && SCROLL_KEYS.has(e.key)) lenis.scrollTo(window.scrollY, { immediate: true, force: true })
}

/** Starts it for the app's lifetime. Returns the stop. */
export function startSmoothScroll() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let stopped = false
  let destroy = () => {}

  const create = async () => {
    const { default: Smooth } = await import('lenis')
    if (stopped || lenis || reduced.matches) return
    const instance = new Smooth({ autoRaf: false, lerp: 0.09, wheelMultiplier: 1, allowNestedScroll: true })
    const task = addFrameTask(
      () => {
        instance.raf(performance.now())
        return instance.isScrolling === 'smooth'
      },
      { first: true },
    )
    // Every move, the wheel's included, comes through scrollTo: wake the
    // loop there. A dormant clock is reset first, or the first frame would
    // count all the time it slept and jump to the end.
    const scrollTo = instance.scrollTo.bind(instance)
    instance.scrollTo = (...args: Parameters<Lenis['scrollTo']>) => {
      if (task.wake()) instance.raf(performance.now())
      scrollTo(...args)
    }
    lenis = instance
    if (locks) instance.stop()
    destroy = () => {
      task.remove()
      instance.destroy()
      lenis = null
    }
  }
  const change = () => (reduced.matches ? destroy() : void create().catch(() => undefined))

  change()
  reduced.addEventListener('change', change)
  document.addEventListener('click', onClick)
  document.addEventListener('keydown', onKey)
  return () => {
    stopped = true
    destroy()
    reduced.removeEventListener('change', change)
    document.removeEventListener('click', onClick)
    document.removeEventListener('keydown', onKey)
  }
}
