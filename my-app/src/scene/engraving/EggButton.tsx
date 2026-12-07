import { useContext, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useEggs } from '../../eggs/context'
import type { EggId } from '../../eggs/registry'
import { TouchHitsContext } from './touchHits'

/* One egg in the engraving: a real button (Enter and Space work), a
   generous invisible hit area, and its animation.

   Clicking plays it: the group carries data-playing for `ms`, and CSS
   keyframes (index.css, "ink eggs") do all the moving, so nothing runs on
   the frame loop and the page is idle again the moment it ends. The first
   play counts the egg; after that it simply plays again. data-played stays
   once it has played, for eggs that keep their end state (the clock, the
   constellation, the cricket link). Reduced motion: the same states,
   reached by fades instead of movement (index.css).

   At most three eggs play at once: a fourth ends the one that started
   first. On touch screens the hit area grows to at least 44px
   (touchHits.ts). */

const MAX_PLAYING = 3
/** The stop functions of the eggs playing now, oldest first. */
const playingNow: (() => void)[] = []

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
  const stopRef = useRef<(() => void) | null>(null)
  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      const i = playingNow.indexOf(stopRef.current!)
      if (i >= 0) playingNow.splice(i, 1)
    },
    [],
  )

  const touch = useContext(TouchHitsContext)
  const register = touch?.register
  const rect = typeof hit === 'string' ? null : hit
  const key = rect?.join(',')
  useLayoutEffect(() => {
    if (!register || !rect) return
    register(id, rect)
    return () => register(id, null)
    // The rectangle's numbers, not its identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [register, id, key])
  const area = (rect && touch?.grown.get(id)) || hit

  const play = () => {
    if (playing) return
    markFound(id, ref.current)
    if (playingNow.length >= MAX_PLAYING) playingNow[0]()
    const stop = () => {
      window.clearTimeout(timer.current)
      const i = playingNow.indexOf(stop)
      if (i >= 0) playingNow.splice(i, 1)
      setPlaying(false)
      onEnd?.()
    }
    stopRef.current = stop
    playingNow.push(stop)
    setPlaying(true)
    setPlayed(true)
    onPlay?.()
    timer.current = window.setTimeout(stop, ms)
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
      {typeof area === 'string' ? (
        <path d={area} fill="transparent" />
      ) : (
        <rect x={area[0]} y={area[1]} width={area[2]} height={Math.max(0, area[3])} fill="transparent" />
      )}
      <g className="egg-art">{children}</g>
    </g>
  )
}
