/* The site's three modes, on <html data-mode>:

   - light and dark: the default site. A first visit follows the system's
     colour scheme, live; a choice made with the switcher is saved and wins
     from then on.
   - sketch: everything built before the default site (the engraved hero,
     the eggs, the dock, the chai table). Never chosen for a visitor: only
     the pencil in the switcher, or ?mode=sketch in the URL, enters it.

   The inline script in index.html applies the same rule before the first
   paint (and saves a ?mode= from the URL); this module is the app's copy.
   Storage can be missing or blocked, so every access is guarded: without
   it a choice lasts for the page. */

export type SiteMode = 'light' | 'dark' | 'sketch'
export type Tone = 'light' | 'dark'

export const MODE_KEY = 'usaid:mode'
/** Set the first time sketch mode is entered: the hints stop for good. */
export const SKETCH_TRIED_KEY = 'usaid:sketch-tried'
/** Sketch mode's own day and night (theme/ThemeProvider.tsx). */
const SKETCH_THEME_KEY = 'usaid:theme'

export function isMode(value: unknown): value is SiteMode {
  return value === 'light' || value === 'dark' || value === 'sketch'
}

export function systemTone(): Tone {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function savedMode(): SiteMode | null {
  try {
    const saved = JSON.parse(localStorage.getItem(MODE_KEY) ?? 'null')
    return isMode(saved?.mode) ? saved.mode : null
  } catch {
    return null
  }
}

export function saveMode(mode: SiteMode) {
  try {
    localStorage.setItem(MODE_KEY, JSON.stringify({ mode }))
  } catch {
    /* The choice lasts for this page only. */
  }
}

/** The mode the inline script put on <html> before the first paint. */
export function pageMode(): SiteMode {
  const mode = document.documentElement.dataset.mode
  return isMode(mode) ? mode : (savedMode() ?? systemTone())
}

export function sketchTried() {
  try {
    return localStorage.getItem(SKETCH_TRIED_KEY) !== null
  } catch {
    // No storage, no way to remember: don't nag on every page.
    return true
  }
}

export function markSketchTried() {
  try {
    localStorage.setItem(SKETCH_TRIED_KEY, '1')
  } catch {
    /* Nothing to remember it in. */
  }
}

/** Entering sketch from light or dark keeps that tone: the sketch opens on
    its day scene from light and its night scene from dark. */
export function carryToneIntoSketch(tone: Tone) {
  try {
    const saved = JSON.parse(localStorage.getItem(SKETCH_THEME_KEY) ?? 'null') ?? {}
    localStorage.setItem(SKETCH_THEME_KEY, JSON.stringify({ ...saved, mode: tone }))
  } catch {
    /* The sketch follows the system instead. */
  }
}
