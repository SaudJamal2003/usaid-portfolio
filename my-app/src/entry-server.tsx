import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App.tsx'
import { setServerPath } from './router'
import { casePages } from './content/caseStudies/registry'
import { CaseRoute } from './components/casePage/CaseRoute'
import { setEagerCaseRoute } from './components/casePage/lazyRoute'
import { pageTitle } from './components/casePage/head'
import { workPage } from './content/site'

/* Build-time render for scripts/prerender.mjs: the markup of one route,
   before any browser state (clock, storage, screen) is known. */
setEagerCaseRoute(CaseRoute)

export function render(path: string) {
  setServerPath(path)
  return renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

export const workHead = () => ({ ...workPage, noindex: false })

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
