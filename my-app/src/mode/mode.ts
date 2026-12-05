/* The site's three modes, on <html data-mode>, and its one tone, on
   <html data-theme>:

   - The tone, light or dark, is the same for every mode (the dock's sun
     and moon). A first visit follows the system's colour scheme, live; a
     choice is saved and wins from then on.
   - light and dark: the default site, in that tone.
   - sketch: everything built before the default site (the engraved hero,
     the eggs, the chai table), in the same tone: paper by day, blueprint by
     night. Never chosen for a visitor: only the pencil in the dock, or
     ?mode=sketch in the URL, turns it on.

   The inline script in index.html applies the same rule before the first
   paint (and saves a ?mode= from the URL); this module is the app's copy.
   Storage can be missing or blocked, so every access is guarded: without
   it a choice lasts for the page. */

export type SiteMode = 'light' | 'dark' | 'sketch'
export type Tone = 'light' | 'dark'

export const MODE_KEY = 'usaid:mode'
/** Set the first time sketch mode is entered: the hints stop for good. */
export const SKETCH_TRIED_KEY = 'usaid:sketch-tried'
/** Sketch mode's old day and night, read once for a saved sketch tone. */
const OLD_SKETCH_THEME_KEY = 'usaid:theme'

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

/** The tone saved with a sketch choice (or sketch's old day/night). */
export function savedSketchTone(): Tone | null {
  try {
    const saved = JSON.parse(localStorage.getItem(MODE_KEY) ?? 'null')
    if (saved?.tone === 'light' || saved?.tone === 'dark') return saved.tone
    const old = JSON.parse(localStorage.getItem(OLD_SKETCH_THEME_KEY) ?? 'null')?.mode
    return old === 'light' || old === 'dark' ? old : null
  } catch {
    return null
  }
}

/** Save the mode, and with sketch its tone (light and dark are their own). */
export function saveMode(mode: SiteMode, tone?: Tone) {
  try {
    localStorage.setItem(MODE_KEY, JSON.stringify(mode === 'sketch' && tone ? { mode, tone } : { mode }))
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

/** The tone on <html>, as the inline script set it before the first paint. */
export function pageTone(): Tone {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}
