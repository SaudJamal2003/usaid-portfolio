/* A page's title, description and robots line in the document head, while
   it is open (case studies and /work); put back when it closes. The
   pre-rendered HTML carries the same (scripts/prerender.mjs). */

/** The production origin (the apex redirects here). */
export const ORIGIN = 'https://www.usaidux.space'

/* The home page's, as index.html has them: what to put back when the page
   was loaded directly, so its own head was there from the start. */
const SITE = { title: 'Usaid Ahmed - Product Designer', description: 'Design is my favorite thing to Overthink.' }

type Head = { title: string; description?: string; noindex: boolean }

function meta(name: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
  const existed = !!el
  if (!el) {
    el = document.createElement('meta')
    el.name = name
    document.head.append(el)
  }
  return { el, existed, before: el.content }
}

export function applyHead({ title, description, noindex }: Head) {
  const beforeTitle = document.title === title ? SITE.title : document.title
  document.title = title
  const desc = meta('description')
  if (desc.before === description) desc.before = SITE.description
  if (description) desc.el.content = description
  const robots = meta('robots')
  if (noindex) robots.el.content = 'noindex, nofollow'
  return () => {
    document.title = beforeTitle
    for (const m of [desc, robots]) {
      if (m.existed) m.el.content = m.before
      else m.el.remove()
    }
  }
}

export const pageTitle = (title: string) => `${title} - Usaid Ahmed`

/** The page's canonical link, or none (the not-found page). */
export function setCanonical(path: string | null) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (path === null) return link?.remove()
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.append(link)
  }
  link.href = ORIGIN + (path === '/' ? '/' : path)
}
