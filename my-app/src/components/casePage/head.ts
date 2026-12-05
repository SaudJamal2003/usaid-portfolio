/* A case study's title, description and robots line in the document head,
   while its page is open; put back as they were when it closes. The
   pre-rendered HTML carries the same (scripts/prerender.mjs). */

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
  const beforeTitle = document.title
  document.title = title
  const desc = meta('description')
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
