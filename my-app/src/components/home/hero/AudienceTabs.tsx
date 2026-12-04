import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { useClientState } from '../../../lib/hydration'

export type Audience = {
  id: 'everyone' | 'recruiters' | 'clients'
  label: string
  panel: ReactNode
}

const PARAM = 'for'

function readInitial(audiences: Audience[]): Audience['id'] {
  try {
    const value = new URLSearchParams(window.location.search).get(PARAM)
    return audiences.find((a) => a.id === value)?.id ?? audiences[0].id
  } catch {
    return audiences[0].id
  }
}

/* Keep the choice in the URL, so a recruiter can be sent a link that opens
   on their tab. replaceState: switching tabs is not a navigation. */
function writeParam(id: Audience['id'], defaultId: Audience['id']) {
  try {
    const url = new URL(window.location.href)
    if (id === defaultId) url.searchParams.delete(PARAM)
    else url.searchParams.set(PARAM, id)
    history.replaceState(history.state, '', url.pathname + url.search + url.hash)
  } catch {
    /* Not worth failing the tab over. */
  }
}

/**
 * Audience tabs above the hero copy: For everyone, Recruiters, Clients.
 * `children` (the headline) sits between the tabs and the panels they swap.
 *
 * A real tablist (arrow keys, Home and End, roving tabindex). All panels sit
 * stacked in one grid cell, so the hero is as tall as the tallest panel and
 * switching never moves anything below it. Hidden panels use visibility, which
 * also takes them out of the accessibility tree and the tab order.
 */
type AudienceTabsProps = {
  audiences: Audience[]
  /** The headline, set between the tab row and the panels. */
  children?: ReactNode
  /** Classes for the box holding the tab row and the headline. On the home
      page that box sits on the sky and is marked [data-sky-text]. */
  skyClassName?: string
}

export function AudienceTabs({ audiences, children, skyClassName = '' }: AudienceTabsProps) {
  const [active, setActive] = useClientState<Audience['id']>(audiences[0].id, () => readInitial(audiences))
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const base = useId().replace(/[^a-zA-Z0-9_-]/g, '')

  const select = (id: Audience['id'], focus = false) => {
    setActive(id)
    writeParam(id, audiences[0].id)
    if (focus) tabRefs.current[audiences.findIndex((a) => a.id === id)]?.focus()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = audiences.findIndex((a) => a.id === active)
    const last = audiences.length - 1
    const next =
      e.key === 'ArrowRight' ? (i === last ? 0 : i + 1)
      : e.key === 'ArrowLeft' ? (i === 0 ? last : i - 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : null
    if (next === null) return
    e.preventDefault()
    select(audiences[next].id, true)
  }

  return (
    <div>
      {/* The sky box is transparent over the scene, so only its contents
          take clicks; the rest falls through to the sun and the eggs. */}
      <div data-sky-text className={`pointer-events-none [&>*]:pointer-events-auto ${skyClassName}`}>
      <div role="tablist" aria-label="Who is this for" onKeyDown={onKeyDown} className="flex w-fit gap-6">
        {audiences.map((audience, i) => {
          const selected = audience.id === active
          return (
            <button
              key={audience.id}
              ref={(el) => {
                tabRefs.current[i] = el
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${audience.id}`}
              aria-selected={selected}
              aria-controls={`${base}-panel-${audience.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(audience.id)}
              className="group relative py-2 text-[16px] font-medium leading-6 text-ink-3 transition-colors duration-[var(--duration-hover)] hover:text-ink aria-selected:text-ink"
            >
              {audience.label}
              {/* The underline mark: an accent fill, so it may use the light accent. */}
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-px h-[3px] origin-left scale-x-0 rounded-full bg-accent transition-transform duration-[var(--duration-enter)] ease-[var(--ease-settle)] group-aria-selected:scale-x-100 motion-reduce:transition-none"
              />
            </button>
          )
        })}
      </div>

      {children}
      </div>

      <div className="pointer-events-auto mt-6 grid">
        {audiences.map((audience) => {
          const selected = audience.id === active
          return (
            <div
              key={audience.id}
              role="tabpanel"
              id={`${base}-panel-${audience.id}`}
              aria-labelledby={`${base}-tab-${audience.id}`}
              tabIndex={selected ? 0 : -1}
              className={`col-start-1 row-start-1 transition-[opacity,visibility] duration-[var(--duration-hover)] ease-[var(--ease-settle)] focus-visible:outline-offset-8 motion-reduce:transition-none ${
                selected ? 'visible opacity-100' : 'invisible opacity-0'
              }`}
            >
              {audience.panel}
            </div>
          )
        })}
      </div>
    </div>
  )
}
