import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App.tsx'
import { setServerPath } from './router'
import { casePages } from './content/caseStudies'
import { pageTitle } from './components/casePage/head'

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

/* The typed case study pages, for scripts/prerender.mjs: each one's path
   and head. An unpublished page is still rendered (reachable by its URL
   for review) but marked noindex; a sitemap, if one is added, should list
   only those with noindex false. */
export function casePageRoutes() {
  return casePages().map((page) => ({
    path: `/work/${page.slug}`,
    title: pageTitle(page.title),
    description: page.summary ?? '',
    noindex: !page.published,
  }))
}
