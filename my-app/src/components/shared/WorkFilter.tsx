import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { caseStudies, workCategories, type WorkCategory } from '../../content/site'
import { DEFAULT_LOOK } from './masonryLook'
import { WorkMasonry, type MasonryProps } from './WorkMasonry'

/* /work's filters: All, then one per type that has a project, over the same
   grid as the home page. All is what is pre-rendered; the choice lives in
   the URL (?type=websites), written with replaceState so it adds no history,
   and read back on load, Back and Forward.

   Toggle buttons in a labelled group (not tabs: there are no separate
   panels), with the result announced politely. A filtered-out card is gone
   from the page, so from the tab order and the accessibility tree; what
   fades out is an inert, hidden copy. Cards that stay slide to their new
   place and new ones fade in; with reduced motion the change is instant. */

type Choice = WorkCategory | null

const CHANGED = 'usaid:work-type'
const TIMING: KeyframeAnimationOptions = { duration: 250, easing: 'cubic-bezier(0.2, 0, 0, 1)' }

const inType = (type: Choice) => (type ? caseStudies.filter((card) => card.category === type) : caseStudies)
const filters = workCategories.filter((category) => inType(category.id).length > 0)
const leads = new Set(filters.map((category) => inType(category.id)[0].slug))

function readType(): Choice {
  const query = new URLSearchParams(window.location.search).get('type')
  return filters.find((category) => category.query === query)?.id ?? null
}

function writeType(type: Choice) {
  const url = new URL(window.location.href)
  const query = filters.find((category) => category.id === type)?.query
  if (query) url.searchParams.set('type', query)
  else url.searchParams.delete('type')
  history.replaceState(history.state, '', url)
  window.dispatchEvent(new Event(CHANGED))
}

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange)
  window.addEventListener(CHANGED, onChange)
  return () => {
    window.removeEventListener('popstate', onChange)
    window.removeEventListener(CHANGED, onChange)
  }
}

function announce(type: Choice) {
  const count = inType(type).length
  const category = filters.find((c) => c.id === type)
  if (!category) return `Showing all ${count} projects`
  return `Showing ${count} ${count === 1 ? category.one : category.many}`
}

/** A picture of a leaving card, where it was, for the fade: no handles for
    the bend effect, nothing to focus or read. */
function ghostOf(card: HTMLElement, left: number, top: number) {
  const copy = card.cloneNode(true) as HTMLElement
  for (const el of [copy, ...copy.querySelectorAll<HTMLElement | SVGElement>('*')]) {
    for (const name of ['data-project', 'data-fx', 'data-fx-live', 'data-fx-bent', 'data-fx-frame', 'data-fx-above', 'id']) el.removeAttribute(name)
    el.style.translate = ''
    if (el instanceof HTMLImageElement) {
      el.loading = 'eager'
      el.decoding = 'sync'
    }
  }
  const ghost = document.createElement('ul')
  ghost.dataset.ghost = ''
  ghost.inert = true
  ghost.setAttribute('aria-hidden', 'true')
  ghost.style.cssText = `position:absolute;left:${left}px;top:${top}px;width:${card.offsetWidth}px;pointer-events:none;z-index:2`
  ghost.append(copy)
  return ghost
}

const cardsIn = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('li[data-project]')]

export function WorkFilter({ look = DEFAULT_LOOK, firstScreen }: Pick<MasonryProps, 'look' | 'firstScreen'>) {
  // "All" while pre-rendering and hydrating, then the URL's.
  const type = useSyncExternalStore(subscribe, readType, () => null)
  const [first] = useState(type)
  const [changed, setChanged] = useState(false)
  if (!changed && type !== first) setChanged(true)

  const row = useRef<HTMLDivElement>(null)
  const grid = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    // The page opened with ?type=: its grid can show now (index.html).
    if (type === readType()) delete document.documentElement.dataset.filterPending
    // The chosen button, in view in the row (never scrolling the page).
    const el = row.current
    const button = el?.querySelector('[aria-pressed="true"]')
    if (!el || !button) return
    const box = el.getBoundingClientRect()
    const at = button.getBoundingClientRect()
    const pad = parseFloat(getComputedStyle(el).paddingLeft)
    if (at.left < box.left + pad) el.scrollLeft -= box.left + pad - at.left
    else if (at.right > box.right - pad) el.scrollLeft += at.right - (box.right - pad)
  }, [type])

  function choose(next: Choice) {
    const wrap = grid.current
    if (next === type || !wrap) return
    wrap.querySelectorAll('[data-ghost]').forEach((ghost) => ghost.remove())
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return writeType(next)

    // First: where every card is, within the grid.
    const origin = wrap.getBoundingClientRect()
    const before = new Map(
      cardsIn(wrap).map((card) => {
        const box = card.getBoundingClientRect()
        return [card.dataset.project, { card, box, x: box.left - origin.left, y: box.top - origin.top }]
      }),
    )
    const staying = new Set(inType(next).map((card) => card.slug))
    const ghosts = [...before]
      .filter(([slug, at]) => !staying.has(slug ?? '') && at.box.bottom > 0 && at.box.top < window.innerHeight)
      .map(([, at]) => ghostOf(at.card, at.x, at.y))
    cardsIn(wrap).forEach((card) => card.getAnimations().forEach((animation) => animation.cancel()))

    flushSync(() => writeType(next))

    // Last, and play from the first.
    const now = wrap.getBoundingClientRect()
    for (const card of cardsIn(wrap)) {
      const from = before.get(card.dataset.project)
      if (!from) {
        card.animate([{ opacity: 0 }, { opacity: 1 }], TIMING)
        continue
      }
      const box = card.getBoundingClientRect()
      const dx = from.x - (box.left - now.left)
      const dy = from.y - (box.top - now.top)
      if (dx || dy) card.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], TIMING)
    }
    for (const ghost of ghosts) {
      wrap.append(ghost)
      ghost.animate([{ opacity: 1 }, { opacity: 0 }], TIMING).onfinish = () => ghost.remove()
    }
  }

  return (
    <>
      <div ref={row} role="group" aria-label="Filter projects by type" className="work-tabs -mx-6 mt-4 flex gap-2 overflow-x-auto px-6 py-1.5 lg:-mx-8 lg:px-8">
        {[{ id: null, label: 'All' }, ...filters].map(({ id, label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={id === type}
            onClick={() => choose(id)}
            className={`relative after:absolute after:inset-x-0 after:-inset-y-0.5 after:content-[''] inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap px-4 leading-5 transition-colors motion-reduce:transition-none ${look.tabClass} ${id === type ? look.tabOnClass : look.tabOffClass}`}
          >
            {label} <span className="text-[12px] tabular-nums">{inType(id).length}</span>
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {changed ? announce(type) : ''}
      </p>
      <div ref={grid} className="relative">
        <WorkMasonry look={look} list={inType(type)} firstScreen={firstScreen} lead={leads} atOnce={changed} />
      </div>
    </>
  )
}
