import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useEggs } from '../../eggs/context'
import type { EggId } from '../../eggs/registry'

/* One egg in the engraving: a real button (Enter and Space work), a
   generous invisible hit area, and its animation.

   Clicking plays it: the group carries data-playing for `ms`, and CSS
   keyframes (index.css, "ink eggs") do all the moving, so nothing runs on
   the frame loop and the page is idle again the moment it ends. The first
   play counts the egg; after that it simply plays again. data-played stays
   once it has played, for eggs that keep their end state (the clock, the
   constellation, the cricket link). Reduced motion: the same states,
   reached by fades instead of movement (index.css). */

export type Hit = [number, number, number, number] | string

type Props = {
  id: EggId
  label: string
  hit: Hit
  /** How long one play lasts, in ms. */
  ms: number
  onPlay?: () => void
  onEnd?: () => void
  className?: string
  children: ReactNode
}

export function EggButton({ id, label, hit, ms, onPlay, onEnd, className = '', children }: Props) {
  const { markFound } = useEggs()
  const ref = useRef<SVGGElement>(null)
  const [playing, setPlaying] = useState(false)
  const [played, setPlayed] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const play = () => {
    if (playing) return
    markFound(id, ref.current)
    setPlaying(true)
    setPlayed(true)
    onPlay?.()
    timer.current = window.setTimeout(() => {
      setPlaying(false)
      onEnd?.()
    }, ms)
  }
  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      play()
    }
  }

  return (
    <g
      ref={ref}
      role="button"
      tabIndex={0}
      aria-label={label}
      data-egg={id}
      data-playing={playing || undefined}
      data-played={played || undefined}
      className={`ink-egg ${className}`}
      style={{ ['--egg-ms' as string]: `${ms}ms` }}
      onClick={play}
      onKeyDown={onKeyDown}
    >
      {typeof hit === 'string' ? (
        <path d={hit} fill="transparent" />
      ) : (
        <rect x={hit[0]} y={hit[1]} width={hit[2]} height={hit[3]} fill="transparent" />
      )}
      <g className="egg-art">{children}</g>
    </g>
  )
}
