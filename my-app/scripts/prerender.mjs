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

import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const ssrDir = join(root, 'dist-ssr')
const ROUTES = [
  { path: '/', file: 'index.html', hero: true },
  { path: '/about', file: 'about/index.html' },
  { path: '/work', file: 'work/index.html' },
  { path: '/work/shukar-hai', file: 'work/shukar-hai/index.html' },
]
const EMPTY_ROOT = '<div id="root"></div>'

const shell = await readFile(join(dist, 'index.html'), 'utf8')
if (!shell.includes(EMPTY_ROOT)) {
  throw new Error('dist/index.html has no empty #root (already pre-rendered?). Run vite build first.')
}

const { render } = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href)

/* The home page's largest paint is the engraving's ink, a CSS mask the
   browser would only find after the stylesheet. Preload it, the phone or the
   desktop copy by the same breakpoint as the CSS (.engraving-ink). CSS masks
   are fetched in CORS mode, so the preload must be too (crossorigin). */
const assets = await readdir(join(dist, 'assets'))
const inkWide = assets.find((f) => /^ink-(?!1448-)[\w-]+\.webp$/.test(f))
const inkNarrow = assets.find((f) => /^ink-1448-[\w-]+\.webp$/.test(f))
if (!inkWide || !inkNarrow) throw new Error('The engraving masks are missing from dist/assets.')
/* Chrome only records a CSS mask for Largest Contentful Paint when the
   element is painted after the mask has arrived; the repaint the mask's own
   arrival causes does not count. Painted before, the ink was only recorded
   when React next touched the page, a second after it was really on screen.
   So the ink waits, hidden (index.css, [data-ink-wait]), until its mask has
   loaded: same picture, since a mask that hasn't loaded paints nothing, but
   the first paint is now the real one. Same file and CORS mode as the
   preload, so nothing downloads twice; an error or 5s lets it show anyway. */
const inkWait =
  `<script>(function(){var d=document.documentElement,i=new Image(),done=function(){delete d.dataset.inkWait};` +
  `d.dataset.inkWait='';i.crossOrigin='anonymous';i.onload=i.onerror=done;setTimeout(done,5000);` +
  `i.src=matchMedia('(min-width: 780px)').matches?'/assets/${inkWide}':'/assets/${inkNarrow}'})()</script>`
const heroPreload =
  `<link rel="preload" as="image" href="/assets/${inkNarrow}" media="(max-width: 779px)" fetchpriority="high" crossorigin>` +
  `<link rel="preload" as="image" href="/assets/${inkWide}" media="(min-width: 780px)" fetchpriority="high" crossorigin>` +
  inkWait

/* The sans and the serif carry the first screen of every page: preload them
   so the text paints in its own face, not the fallback. Caveat and Inter
   Tight load when text set in them appears. Fonts are always CORS. */
const font = (name) => {
  const file = assets.find((f) => new RegExp(`^${name}-[\\w-]+\\.woff2$`).test(f))
  if (!file) throw new Error(`The ${name} font is missing from dist/assets.`)
  return `<link rel="preload" as="font" type="font/woff2" href="/assets/${file}" crossorigin>`
}
const fontPreload = font('figtree') + font('instrument-serif')

await writeFile(join(dist, 'spa.html'), shell.replace('</head>', `${fontPreload}</head>`))
for (const route of ROUTES) {
  const html = render(route.path)
  if (!html || html.length < 1000) throw new Error(`${route.path} rendered almost nothing (${html.length} chars)`)
  const file = join(dist, route.file)
  await mkdir(dirname(file), { recursive: true })
  const page = shell.replace('</head>', `${fontPreload}${route.hero ? heroPreload : ''}</head>`)
  await writeFile(file, page.replace(EMPTY_ROOT, `<div id="root">${html}</div>`))
  console.log(`prerender: ${route.path} -> dist/${route.file} (${Math.round(html.length / 1024)} KB of markup)`)
}

// The server bundle is only a build tool; it is never deployed.
await rm(ssrDir, { recursive: true, force: true })
