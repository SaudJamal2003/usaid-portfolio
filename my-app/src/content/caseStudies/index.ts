/* Which slugs have a page on the typed case study template: one file per
   project in this folder, <slug>.ts, with the page as its default export.
   Add a project by adding its file, plus one rewrite in vercel.json:
     { "source": "/work/<slug>", "destination": "/work/<slug>/index.html" }
   (JSON takes no comments, so the reason lives here: without it, the
   catch-all rewrite would serve the empty spa.html instead of the page's
   pre-rendered file. Exact path, no wildcard.)

   Only the file names reach the main bundle (from the build-time glob).
   The pages themselves, and the template, load as their own chunk when a
   case study is opened (components/casePage/lazyRoute.ts); their registry
   is registry.ts. The older pages (Shukar Hai's hand-built one, the block
   pages from snapshot/caseStudies.json) keep their routes. */

/* An unpublished page is named in the second pattern, here and in
   registry.ts, so a production build has neither its route nor its text
   (vite.config.ts, INCLUDE_UNPUBLISHED). */
const files = __INCLUDE_DRAFTS__
  ? import.meta.glob(['./*.ts', '!./index.ts', '!./types.ts', '!./registry.ts'])
  : __INCLUDE_UNPUBLISHED__
    ? import.meta.glob(['./*.ts', '!./index.ts', '!./types.ts', '!./registry.ts', '!./shukar-hai.ts'])
    : import.meta.glob(['./*.ts', '!./index.ts', '!./types.ts', '!./registry.ts', '!./dayframe.ts', '!./oro-patient.ts', '!./shukar-hai.ts'])

/* A file whose page is served under another address for now: the rebuilt
   Shukar Hai waits beside the live page (/work/shukar-hai) until it
   replaces it. */
const SERVED_AS: Record<string, string> = { 'shukar-hai': 'shukar-hai-new' }

export const CASE_PAGE_SLUGS: readonly string[] = Object.keys(files).map((file) => SERVED_AS[file.slice(2, -3)] ?? file.slice(2, -3))

export const isCasePage = (slug: string) => CASE_PAGE_SLUGS.includes(slug)
