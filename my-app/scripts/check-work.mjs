/* Fails the build if /work and the home page's work section do not list the
   same projects: ids, order, titles, tags, accessible names, links and
   thumbnail sources, read from the two pre-rendered pages. It also fails
   if any pre-rendered page links an unpublished case study.

   Run after scripts/prerender.mjs (npm run build does), or on its own with
   `npm run check:work`. */

import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const UNPUBLISHED = ['/work/dayframe', '/work/oro-patient', '/work/shukar-hai-new']
const fail = (message) => {
  console.error(`check-work: FAILED. ${message}`)
  process.exit(1)
}

const text = (html) => html.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, '').trim()
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'))?.[1] ?? ''

async function cards(file) {
  const html = await readFile(join(dist, file), 'utf8')
  const section = html.match(/<section id="work"[\s\S]*?<\/section>/)?.[0]
  if (!section) fail(`${file} has no work section`)
  return section
    .split(/(?=<li data-project=)/)
    .slice(1)
    .map((li) => {
      const img = li.match(/<img[^>]*>/)?.[0] ?? ''
      // The chip row: the name, then the tags.
      const row = li.match(/<span data-fx-above="" class="absolute inset-x-2 bottom-2[^"]*">([\s\S]*?<\/span>)<\/span>/)?.[1] ?? ''
      const [title, ...tags] = [...row.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/g)].map((m) => text(m[1]))
      return {
        id: attr(li, 'data-project'),
        order: Number(li.match(/style="order:(\d+)"/)?.[1]),
        title,
        tags,
        name: text(li.match(/<span class="sr-only">([\s\S]*?)<\/span>/)?.[1] ?? ''),
        href: attr(li.match(/<a [^>]*>/)?.[0] ?? '', 'href'),
        src: attr(img, 'src'),
        srcSet: attr(img, 'srcset'),
      }
    })
}

const home = await cards('index.html')
const work = await cards('work/index.html')

if (!home.length) fail('the home page lists no projects')
const incomplete = [...home, ...work].find((c) => !c.id || !c.title || !c.tags.length || !c.name || !c.src)
if (incomplete) fail(`could not read a card: ${JSON.stringify(incomplete)}`)
if (home.length !== work.length) fail(`home lists ${home.length} projects, /work lists ${work.length}`)
for (let i = 0; i < home.length; i++) {
  for (const key of Object.keys(home[i])) {
    const a = JSON.stringify(home[i][key])
    const b = JSON.stringify(work[i][key])
    if (a !== b) fail(`${home[i].id}, ${key}: home has ${a}, /work has ${b}`)
  }
}

const pages = (await readdir(dist, { recursive: true })).filter((f) => f.endsWith('.html'))
for (const page of pages) {
  const html = await readFile(join(dist, page), 'utf8')
  const linked = UNPUBLISHED.find((path) => html.includes(`href="${path}`))
  if (linked) fail(`${relative('.', page)} links ${linked}`)
}

console.log(`check-work: /work and the home page list the same ${home.length} projects`)
for (const card of [...home].sort((a, b) => a.order - b.order)) {
  console.log(`  ${card.order + 1}  ${card.id.padEnd(20)} ${card.title.padEnd(20)} ${card.tags.join(', ').padEnd(16)} ${card.src}`)
}
console.log(`check-work: no link to ${UNPUBLISHED.join(' or ')} in ${pages.length} pre-rendered pages`)
