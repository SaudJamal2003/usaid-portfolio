import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'

/* Critique (C, or the marker in the header), a tool in every mode: a marker
   in the mode's accent over the whole page. Scribble on
   anything; the marks scroll with the page. Clear wipes them, C or Esc
   leaves, and nothing is saved anywhere.

   The marks are SVG paths on one layer the size of the document, so a long
   page costs a few paths, not a page-sized bitmap. The wheel still scrolls
   the page underneath. */

type Size = { width: number; height: number }

const pageSize = (): Size => ({
  width: document.documentElement.scrollWidth,
  height: document.documentElement.scrollHeight,
})

export default function CritiqueMode({ onExit }: { onExit: () => void }) {
  const [size, setSize] = useState<Size>(pageSize)
  const [marks, setMarks] = useState<string[]>([])
  const live = useRef<SVGPathElement>(null)
  const points = useRef<string[]>([])
  const drawing = useRef<number | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onExit()
    const observer = new ResizeObserver(() => setSize(pageSize()))
    observer.observe(document.body)
    document.addEventListener('keydown', onKey)
    return () => {
      observer.disconnect()
      document.removeEventListener('keydown', onKey)
    }
  }, [onExit])

  const at = (e: PointerEvent<SVGSVGElement>) => `${Math.round(e.pageX)} ${Math.round(e.pageY)}`

  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return
    drawing.current = e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId)
    points.current = [`M${at(e)}`, `L${at(e)}`]
    live.current?.setAttribute('d', points.current.join(''))
  }
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (drawing.current !== e.pointerId) return
    points.current.push(`L${at(e)}`)
    live.current?.setAttribute('d', points.current.join(''))
  }
  const onUp = (e: PointerEvent<SVGSVGElement>) => {
    if (drawing.current !== e.pointerId) return
    drawing.current = null
    const d = points.current.join('')
    points.current = []
    live.current?.setAttribute('d', '')
    setMarks((m) => [...m, d])
  }

  return createPortal(
    <>
      <svg
        aria-hidden="true"
        className="critique-layer absolute left-0 top-0 z-[var(--z-overlay)] touch-none"
        width={size.width}
        height={size.height}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <g fill="none" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" opacity="0.9">
          {marks.map((d, i) => (
            <path key={i} d={d} />
          ))}
          <path ref={live} />
        </g>
      </svg>

      <div
        role="region"
        aria-label="Critique mode"
        className="fixed left-1/2 top-4 z-[var(--z-overlay)] flex -translate-x-1/2 items-center gap-3 rounded-[14px] border border-hairline bg-surface py-1.5 ps-4 pe-1.5 font-sans text-[15px] text-ink shadow-card"
      >
        <span className="font-medium">Critique</span>
        <span className="text-ink-2">Mark up anything. Nothing is saved.</span>
        <button
          type="button"
          onClick={() => setMarks([])}
          className="inline-flex h-9 items-center rounded-[10px] border border-hairline-strong px-3 font-medium text-ink transition-colors duration-[var(--duration-hover)] hover:bg-raised"
        >
          Clear
        </button>
        <button type="button" onClick={onExit} className="inline-flex h-9 items-center rounded-[10px] bg-ink px-3 font-medium text-bg">
          Exit (C or Esc)
        </button>
      </div>
    </>,
    document.body,
  )
}
