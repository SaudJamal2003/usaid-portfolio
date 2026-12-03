import { useEffect, useRef, useState } from 'react'

/**
 * A silent looping video for the case-study pages.
 *
 * It loads nothing until it is about a screen away, plays only while it is
 * on screen, and pauses when scrolled past or when the tab is hidden, so a
 * long recording never competes with the top of the page for a phone's
 * bandwidth. With reduced motion it does not start by itself: it shows its
 * controls and waits for a press.
 */
export function LoopVideo({
  src,
  poster,
  className = '',
  width,
  height,
  label,
}: {
  src: string
  /** A still of the first frame, shown until it plays (and in place of it
   *  with reduced motion). */
  poster?: string
  className?: string
  width?: number
  height?: number
  /** What the recording shows, for screen readers. */
  label: string
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const [still, setStill] = useState(false)

  useEffect(() => {
    const video = ref.current
    if (!video) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false

    const sync = () => {
      if (reduce.matches) {
        setStill(true)
        return
      }
      setStill(false)
      if (visible && !document.hidden) void video.play().catch(() => undefined)
      else video.pause()
    }

    // A screen away: start fetching, so it is ready when it arrives.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || reduce.matches) return
        video.preload = 'auto'
        near.disconnect()
      },
      { rootMargin: '100% 0px' },
    )
    // On screen: play; off screen: pause.
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    near.observe(video)
    onScreen.observe(video)
    document.addEventListener('visibilitychange', sync)
    reduce.addEventListener('change', sync)
    sync()
    return () => {
      near.disconnect()
      onScreen.disconnect()
      document.removeEventListener('visibilitychange', sync)
      reduce.removeEventListener('change', sync)
    }
  }, [])

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      loop
      muted
      playsInline
      preload="none"
      controls={still}
      aria-label={label}
      width={width}
      height={height}
      className={className}
    />
  )
}
