/* Pre-renders "/", "/about", "/work" and "/work/shukar-hai" to static HTML
   in `npm run build` (check-work.mjs then compares "/" with "/work").

   The site is a client-rendered SPA, so the HTML used to be an empty
   <div id="root">: nothing painted until the JavaScript ran, and the hero
   portrait (the largest paint) was only discovered then. This renders each
   page with React's server renderer (dist-ssr/entry-server.js, built from
   src/entry-server.tsx) and writes the markup into the built HTML:

     dist/index.html        "/"
     dist/about/index.html  "/about"
     dist/work/shukar-hai/index.html
                            "/work/shukar-hai"
     dist/work/cric-pr/index.html   "/work/cric-pr"
     dist/404.html          any other address (sent with a 404 status)

   No browser is needed, so it runs on any build machine.

   The markup is what the page looks like before anything is known about the
   visitor: no clock, storage or screen size. The rooftop scene is an empty
   band (src/scene/Scene.tsx); the theme is set before paint by the inline
   script in index.html. On load, React renders over the snapshot
   (createRoot, not hydration), because the hour-dependent parts differ by
   design. */

import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const ssrDir = join(root, 'dist-ssr')
const EMPTY_ROOT = '<div id="root"></div>'

const shell = await readFile(join(dist, 'index.html'), 'utf8')
if (!shell.includes(EMPTY_ROOT)) {
  throw new Error('dist/index.html has no empty #root (already pre-rendered?). Run vite build first.')
}

const { render, casePageRoutes, pageRoutes, origin } = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href)

/* Every page with its own title, description, canonical and social tags
   (src/content/pages.ts), and the typed case study pages the build includes
   (an unpublished one is noindex, and each needs a rewrite in vercel.json).
   404.html is what the host sends, with that status, for anything else. */
const escape = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const headFor = (page) => (html) => {
  const meta = (attr, name, value) => (out) => out.replace(new RegExp(`(<meta\\s+${attr}="${name}"\\s+content=")[^"]*(")`), (_, a, b) => a + escape(value) + b)
  let out = html.replace(/<title>[^<]*<\/title>/, `<title>${escape(page.title)}</title>`)
  if (page.description) {
    for (const set of [meta('name', 'description', page.description), meta('property', 'og:description', page.description), meta('name', 'twitter:description', page.description)]) out = set(out)
  }
  for (const set of [meta('property', 'og:title', page.title), meta('name', 'twitter:title', page.title)]) out = set(out)
  if (page.noindex) return out.replace('</head>', '<meta name="robots" content="noindex, nofollow"></head>')
  const url = origin + (page.path === '/' ? '/' : page.path)
  return meta('property', 'og:url', url)(out).replace('</head>', `<link rel="canonical" href="${url}"></head>`)
}
const fileOf = (path) => (path === '/' ? 'index.html' : `${path.slice(1)}/index.html`)
const ROUTES = [
  // The home page keeps index.html's own description for its social tags.
  ...pageRoutes().map((page) => ({ path: page.path, file: fileOf(page.path), head: headFor(page.path === '/' ? { ...page, description: '' } : page) })),
  ...casePageRoutes().map((page) => ({ path: page.path, file: fileOf(page.path), head: headFor(page) })),
  { path: '/404', file: '404.html', head: headFor({ path: '/404', title: 'Page not found - Usaid Ahmed', description: 'This page is not available.', noindex: true }), mark: ' data-not-found' },
]

const assets = await readdir(join(dist, 'assets'))

/* The markup is the default site in light (src/mode): dark is the same
   markup under other tokens, and sketch mode renders on the client over it
   (main.tsx), so nothing of sketch mode is preloaded here. */

/* The default site's sans (Figtree) and display face (Inter Tight) carry
   the first screen of every page: preload them so the text paints in its
   own face, not the fallback. Caveat, and sketch mode's serif, load when
   text set in them appears. Fonts are always CORS. */
const font = (name) => {
  const file = assets.find((f) => new RegExp(`^${name}-[\\w-]+\\.woff2$`).test(f))
  if (!file) throw new Error(`The ${name} font is missing from dist/assets.`)
  return `<link rel="preload" as="font" type="font/woff2" href="/assets/${file}" crossorigin>`
}
const fontPreload = font('figtree') + font('inter-tight')

/* The stylesheet goes into each page, so nothing holds up the first paint
   but the HTML itself. */
const sheet = shell.match(/<link rel="stylesheet"[^>]*href="\/assets\/(index-[\w-]+\.css)"[^>]*>/)
if (!sheet) throw new Error('dist/index.html has no stylesheet link to inline.')
const css = await readFile(join(dist, 'assets', sheet[1]), 'utf8')
const inlined = shell.replace(sheet[0], () => `<style>${css}</style>`)

for (const route of ROUTES) {
  const html = render(route.path)
  if (!html || html.length < 1000) throw new Error(`${route.path} rendered almost nothing (${html.length} chars)`)
  const file = join(dist, route.file)
  await mkdir(dirname(file), { recursive: true })
  let page = inlined.replace('</head>', () => `${fontPreload}</head>`)
  if (route.head) page = route.head(page)
  await writeFile(file, page.replace(EMPTY_ROOT, `<div id="root"${route.mark ?? ''}>${html}</div>`))
  console.log(`prerender: ${route.path} -> dist/${route.file} (${Math.round(html.length / 1024)} KB of markup)`)
}

// The server bundle is only a build tool; it is never deployed.
await rm(ssrDir, { recursive: true, force: true })
