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
     dist/spa.html          the empty shell, for every other route
                            (vercel.json sends the rest there)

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
const ROUTES = [
  { path: '/', file: 'index.html' },
  { path: '/about', file: 'about/index.html' },
  { path: '/work', file: 'work/index.html' },
  { path: '/work/shukar-hai', file: 'work/shukar-hai/index.html' },
]
const EMPTY_ROOT = '<div id="root"></div>'

const shell = await readFile(join(dist, 'index.html'), 'utf8')
if (!shell.includes(EMPTY_ROOT)) {
  throw new Error('dist/index.html has no empty #root (already pre-rendered?). Run vite build first.')
}

const { render, casePageRoutes, workHead } = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href)

/* The typed case study pages (src/content/caseStudies): each with its own
   title and description, and noindex while unpublished. Each needs a
   rewrite in vercel.json to its file, like /work/shukar-hai's. */
const escape = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const headOf = (page) => (html) => {
  let out = html.replace(/<title>[^<]*<\/title>/, `<title>${escape(page.title)}</title>`)
  if (page.description) out = out.replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${escape(page.description)}$2`)
  if (page.noindex) out = out.replace('</head>', '<meta name="robots" content="noindex, nofollow"></head>')
  return out
}
ROUTES.find((route) => route.path === '/work').head = headOf(workHead())
for (const page of casePageRoutes()) {
  ROUTES.push({ path: page.path, file: `${page.path.slice(1)}/index.html`, head: headOf(page) })
}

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

await writeFile(join(dist, 'spa.html'), shell.replace('</head>', `${fontPreload}</head>`))
for (const route of ROUTES) {
  const html = render(route.path)
  if (!html || html.length < 1000) throw new Error(`${route.path} rendered almost nothing (${html.length} chars)`)
  const file = join(dist, route.file)
  await mkdir(dirname(file), { recursive: true })
  let page = shell.replace('</head>', `${fontPreload}</head>`)
  if (route.head) page = route.head(page)
  await writeFile(file, page.replace(EMPTY_ROOT, `<div id="root">${html}</div>`))
  console.log(`prerender: ${route.path} -> dist/${route.file} (${Math.round(html.length / 1024)} KB of markup)`)
}

// The server bundle is only a build tool; it is never deployed.
await rm(ssrDir, { recursive: true, force: true })
