import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

/* Inspect (I, or the ruler in the header), a tool in every mode: the page's real
   layout, read from the live DOM rather than drawn from memory.

   - Columns: the grid of the section in view ([data-grid], from its computed
     grid-template-columns and gap), or the page's content column.
   - Spacing: hover, or Tab to, anything to see its size, padding and margin.
   - Type scale: every text style the page actually uses, largest first.

   I or Esc exits; so does the Exit button. Nothing here takes clicks except
   the bar and the panel, so the page stays usable underneath. */

type Rect = { left: number; top: number; width: number; height: number }
type Box = {
  rect: Rect
  padding: [number, number, number, number]
  margin: [number, number, number, number]
  label: string
}
type Columns = { name: string; left: number; right: number; tracks: Rect[]; summary: string }
type TypeRow = { size: number; line: number; family: string; weight: string; count: number }

const px = (v: string) => Math.round(parseFloat(v) || 0)
const round = (n: number) => Math.round(n)

function isOverlay(el: Element | null) {
  return !!el?.closest('[data-inspect-ui]')
}

function measureBox(el: Element): Box | null {
  if (isOverlay(el) || el === document.body || el === document.documentElement) return null
  const r = el.getBoundingClientRect()
  if (!r.width || !r.height) return null
  const s = getComputedStyle(el)
  const padding: Box['padding'] = [px(s.paddingTop), px(s.paddingRight), px(s.paddingBottom), px(s.paddingLeft)]
  const margin: Box['margin'] = [px(s.marginTop), px(s.marginRight), px(s.marginBottom), px(s.marginLeft)]
  const parts = [`${round(r.width)} × ${round(r.height)}`]
  if (padding.some(Boolean)) parts.push(`padding ${padding.join(' ')}`)
  if (margin.some(Boolean)) parts.push(`margin ${margin.join(' ')}`)
  const hasText = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())
  if (hasText) parts.push(`${px(s.fontSize)}/${px(s.lineHeight) || 'normal'} ${s.fontFamily.split(',')[0].replace(/["']/g, '')}`)
  return { rect: { left: r.left, top: r.top, width: r.width, height: r.height }, padding, margin, label: parts.join(' · ') }
}

function measureColumns(): Columns | null {
  const inView = (el: Element) => {
    const r = el.getBoundingClientRect()
    return r.bottom > 0 && r.top < innerHeight && r.width > 0
  }
  const grid = [...document.querySelectorAll<HTMLElement>('[data-grid]')].find(inView)
  const host = grid ?? document.querySelector<HTMLElement>('#experience, main section, main')
  if (!host) return null
  const r = host.getBoundingClientRect()
  const s = getComputedStyle(host)
  const left = r.left + px(s.paddingLeft)
  const right = r.right - px(s.paddingRight)
  const name = grid?.dataset.grid ?? 'Content'
  if (s.display === 'grid') {
    const widths = s.gridTemplateColumns.split(' ').map(parseFloat).filter((n) => n > 0)
    const gap = parseFloat(s.columnGap) || 0
    let x = left
    const tracks = widths.map((w) => {
      const t = { left: x, top: 0, width: w, height: innerHeight }
      x += w + gap
      return t
    })
    return {
      name,
      left,
      right,
      tracks,
      summary: `${widths.length} columns of ${widths.map(round).join(' and ')}px, gap ${round(gap)}px, padding ${px(s.paddingLeft)}px`,
    }
  }
  return {
    name,
    left,
    right,
    tracks: [{ left, top: 0, width: right - left, height: innerHeight }],
    summary: `one column, ${round(right - left)}px wide, padding ${px(s.paddingLeft)}px`,
  }
}

function measureTypeScale(): TypeRow[] {
  const rows = new Map<string, TypeRow>()
  for (const el of document.body.querySelectorAll('*')) {
    if (isOverlay(el) || el.closest('[aria-hidden="true"], svg')) continue
    const text = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())
    if (!text || !el.getClientRects().length) continue
    const s = getComputedStyle(el)
    if (s.visibility === 'hidden') continue
    const size = px(s.fontSize)
    const line = px(s.lineHeight)
    const family = s.fontFamily.split(',')[0].replace(/["']/g, '')
    const key = `${size}/${line}/${family}/${s.fontWeight}`
    const row = rows.get(key)
    if (row) row.count += 1
    else rows.set(key, { size, line, family, weight: s.fontWeight, count: 1 })
  }
  return [...rows.values()].sort((a, b) => b.size - a.size || b.count - a.count).slice(0, 9)
}

export default function InspectMode({ onExit }: { onExit: () => void }) {
  const [box, setBox] = useState<Box | null>(null)
  const [columns, setColumns] = useState<Columns | null>(measureColumns)
  const [types] = useState<TypeRow[]>(measureTypeScale)

  useEffect(() => {
    let target: Element | null = null
    const refresh = () => {
      setColumns(measureColumns())
      setBox(target ? measureBox(target) : null)
    }
    const onMove = (e: PointerEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY)
      if (el === target) return
      target = el
      setBox(el ? measureBox(el) : null)
    }
    // Keyboard users inspect whatever has focus.
    const onFocus = (e: FocusEvent) => {
      target = e.target as Element
      setBox(measureBox(target))
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onExit()
    document.addEventListener('pointermove', onMove)
    document.addEventListener('focusin', onFocus)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', refresh, { passive: true })
    window.addEventListener('resize', refresh)
    return () => {
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('focusin', onFocus)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', refresh)
      window.removeEventListener('resize', refresh)
    }
  }, [onExit])

  const r = box?.rect
  const [pt, pr, pb, pl] = box?.padding ?? [0, 0, 0, 0]
  const [mt, mr, mb, ml] = box?.margin ?? [0, 0, 0, 0]

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[var(--z-overlay)] font-sans">
      {/* Columns of the section in view. */}
      {columns?.tracks.map((t, i) => (
        <div key={i} className="inspect-column absolute inset-y-0" style={{ left: t.left, width: t.width }} />
      ))}
      {columns && (
        <>
          <div className="inspect-edge absolute inset-y-0" style={{ left: columns.left }} />
          <div className="inspect-edge absolute inset-y-0" style={{ left: columns.right }} />
        </>
      )}

      {/* The element under the pointer or focus: margin, padding, content. */}
      {r && (
        <>
          <div
            className="inspect-margin absolute"
            style={{ left: r.left - ml, top: r.top - mt, width: r.width + ml + mr, height: r.height + mt + mb }}
          />
          <div className="inspect-box absolute" style={{ left: r.left, top: r.top, width: r.width, height: r.height }}>
            <div className="inspect-padding absolute inset-0" style={{ borderWidth: `${pt}px ${pr}px ${pb}px ${pl}px` }} />
          </div>
          <p
            className="absolute max-w-[min(520px,calc(100vw-32px))] rounded-[8px] bg-ink px-2 py-1 text-[13px] font-medium leading-5 text-bg tabular-nums"
            style={{ left: Math.max(8, Math.min(r.left, innerWidth - 360)), top: r.top > 36 ? r.top - 32 : r.top + r.height + 6 }}
          >
            {box.label}
          </p>
        </>
      )}

      {/* Bar and type scale: the only parts that take the pointer. */}
      <div
        data-inspect-ui
        role="region"
        aria-label="Inspect mode"
        className="pointer-events-auto absolute left-1/2 top-4 flex -translate-x-1/2 items-center gap-3 rounded-[14px] border border-hairline bg-surface py-1.5 ps-4 pe-1.5 text-[15px] text-ink shadow-card"
      >
        <span className="font-medium">Inspect</span>
        {columns && <span className="text-ink-2">{columns.name}: {columns.summary}</span>}
        <button
          type="button"
          onClick={onExit}
          className="inline-flex h-9 items-center rounded-[10px] bg-ink px-3 font-medium text-bg"
        >
          Exit (I or Esc)
        </button>
      </div>

      <section
        data-inspect-ui
        aria-label="Type scale in use"
        className="pointer-events-auto absolute bottom-24 left-4 w-[300px] rounded-[16px] border border-hairline bg-surface p-4 text-ink shadow-card"
      >
        <h2 className="text-[15px] font-semibold leading-6">Type scale in use</h2>
        <ul className="mt-2 flex flex-col gap-1 text-[14px] leading-5 tabular-nums">
          {types.map((t) => (
            <li key={`${t.size}-${t.line}-${t.family}-${t.weight}`} className="flex items-baseline justify-between gap-3">
              <span>
                {t.size}/{t.line || 'normal'} <span className="text-ink-2">{t.family} {t.weight}</span>
              </span>
              <span className="text-ink-3">×{t.count}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>,
    document.body,
  )
}
