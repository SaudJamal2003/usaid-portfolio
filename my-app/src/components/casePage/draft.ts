/* The draft view: /work/<slug>?draft=1, in development only. In a
   production build import.meta.env.DEV is false, so DRAFT folds to false
   and everything behind it (the placeholders, the checklist) is dropped
   from the bundle. */

export const DRAFT: boolean = import.meta.env.DEV && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('draft') === '1'
