/* Pre-renders "/", "/about" and "/work/shukar-hai" to static HTML, as the
   last step of `npm run build`.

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

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const ssrDir = join(root, 'dist-ssr')
const ROUTES = [
  { path: '/', file: 'index.html' },
  { path: '/about', file: 'about/index.html' },
  { path: '/work/shukar-hai', file: 'work/shukar-hai/index.html' },
]
const EMPTY_ROOT = '<div id="root"></div>'

const shell = await readFile(join(dist, 'index.html'), 'utf8')
if (!shell.includes(EMPTY_ROOT)) {
  throw new Error('dist/index.html has no empty #root (already pre-rendered?). Run vite build first.')
}

const { render } = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href)

await writeFile(join(dist, 'spa.html'), shell)
for (const route of ROUTES) {
  const html = render(route.path)
  if (!html || html.length < 1000) throw new Error(`${route.path} rendered almost nothing (${html.length} chars)`)
  const file = join(dist, route.file)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, shell.replace(EMPTY_ROOT, `<div id="root">${html}</div>`))
  console.log(`prerender: ${route.path} -> dist/${route.file} (${Math.round(html.length / 1024)} KB of markup)`)
}

// The server bundle is only a build tool; it is never deployed.
await rm(ssrDir, { recursive: true, force: true })
