import { useEffect, useMemo, useRef, useState } from 'react'
import { letter, type SectionId } from './sections'

/* A case study's sections, numbered, with the solution's parts under "The
   solution", lettered as on the page (a, b, c ...). From 1280px: a list
   held at the left while the page scrolls, the section in view marked in
   the accent (scroll-spy; the colour changes at once, nothing moves).
   Narrower: a "Jump to" menu at the top of the content. Both are plain
   anchor links, so they work before (and without) the script. */

const number = (i: number) => String(i + 1).padStart(2, '0')

type Part = { id: string; title: string }
type Item = { id: SectionId; label: string }

function useCurrent(ids: SectionId[]) {
  const [current, setCurrent] = useState<SectionId | null>(null)
  useEffect(() => {
    const sections = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el)
    if (!sections.length) return
    const seen = new Set<string>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) seen.add(e.target.id)
          else seen.delete(e.target.id)
        }
        // The first section, in page order, crossing the band near the top.
        // Above the first section, none.
        const first = ids.find((id) => seen.has(id))
        if (first) setCurrent(first)
        else if (sections[0].getBoundingClientRect().top > 120) setCurrent(null)
      },
      { rootMargin: '-120px 0px -55% 0px' },
    )
    for (const el of sections) io.observe(el)
    return () => io.disconnect()
  }, [ids])
  return current
}

export function SectionNav({ items, solutions = [] }: { items: Item[]; solutions?: Part[] }) {
  // One list for as long as the sections are the same, so the spy is set up once.
  const key = items.map((item) => item.id).join(' ')
  const ids = useMemo(() => key.split(' ') as SectionId[], [key])
  const current = useCurrent(ids)
  return (
    <nav aria-label="Sections" className="sticky top-28 hidden xl:block">
      <ol className="flex flex-col gap-1">
        {items.map(({ id, label }, i) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={current === id ? 'location' : undefined}
              className="flex gap-3 rounded-[8px] py-1 text-[14px] leading-5 text-ink-2 hover:text-ink aria-[current]:text-accent-text"
            >
              <span className="tabular-nums">{number(i)}</span>
              <span>{label}</span>
            </a>
            {id === 'solution' && solutions.length > 0 && (
              <ol className="mb-1 ms-[29px] flex flex-col">
                {solutions.map((s, k) => (
                  <li key={s.id}>
                    <a href={`#solution-${s.id}`} className="flex gap-2 rounded-[8px] py-1 text-[13px] leading-5 text-ink-2 hover:text-ink">
                      <span aria-hidden="true" className="w-3 shrink-0 text-accent-text">
                        {letter(k)}
                      </span>
                      <span>{s.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function JumpMenu({ items, solutions = [] }: { items: Item[]; solutions?: Part[] }) {
  const menu = useRef<HTMLDetailsElement>(null)
  const close = () => {
    if (menu.current) menu.current.open = false
  }
  return (
    <details ref={menu} className="cs-jump group mb-12 xl:hidden">
      <summary className="cs-button inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-[12px] border border-ink bg-surface px-4 text-[14px] font-medium text-ink [&::-webkit-details-marker]:hidden">
        Jump to
        <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 group-open:rotate-180 motion-reduce:transition-none">
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <nav aria-label="Sections">
        <ol className="mt-3 flex flex-col rounded-[12px] border border-hairline bg-surface p-2">
          {items.map(({ id, label }, i) => (
            <li key={id}>
              <a href={`#${id}`} onClick={close} className="flex min-h-11 items-center gap-3 rounded-[8px] px-3 text-[15px] text-ink hover:bg-raised">
                <span className="tabular-nums text-ink-2">{number(i)}</span>
                {label}
              </a>
              {id === 'solution' && solutions.length > 0 && (
                <ol className="ms-[34px] flex flex-col">
                  {solutions.map((s, k) => (
                    <li key={s.id}>
                      <a href={`#solution-${s.id}`} onClick={close} className="flex min-h-11 items-center gap-2 rounded-[8px] px-3 text-[14px] text-ink hover:bg-raised">
                        <span aria-hidden="true" className="w-3 shrink-0 text-accent-text">
                          {letter(k)}
                        </span>
                        {s.title}
                      </a>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </details>
  )
}
