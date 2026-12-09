import { useEffect, useRef } from 'react'

/* A card's hover video: the card's own picture with its screens in motion
   (scripts/card-video-lib.mjs), laid over the still.

   Nothing is requested until a mouse has rested on the card for INTENT ms;
   then the <video> is made and plays, and fades in over the still once it is
   playing. On leave it fades out and goes back to its first frame. None of it
   without hover (touch), with reduced motion or with Save-Data.

   The bend (workBend/bendEffect.ts) says when the card is not flat, with
   data-video-bent on the card and a "cardbend" event: the still shows then. */

const INTENT = 100
/** As .card-video's transition (index.css). */
const FADE = 150

const wanted = () =>
  window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData

export function CardVideo({ webm, mp4 }: { webm: string; mp4: string }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const layer = ref.current
    const card = layer?.closest('li')
    if (!layer || !card || !wanted()) return
    // No hover dim on the still under a video (index.css, bendEffect).
    card.dataset.videoOn = ''

    let video: HTMLVideoElement | null = null
    let intent = 0
    let reset = 0
    // Rested on long enough to play.
    let on = false

    const flat = () => card.dataset.videoBent === undefined
    const show = () => {
      if (on && flat() && video && !video.paused) layer.dataset.show = ''
    }
    const play = () => {
      if (!on || !flat()) return
      window.clearTimeout(reset)
      if (!video) {
        video = document.createElement('video')
        video.muted = true
        video.loop = true
        video.playsInline = true
        video.preload = 'none'
        video.disablePictureInPicture = true
        video.tabIndex = -1
        for (const [src, type] of [
          [webm, 'video/webm'],
          [mp4, 'video/mp4'],
        ]) {
          const source = document.createElement('source')
          source.src = src
          source.type = type
          video.append(source)
        }
        video.addEventListener('playing', show)
        layer.append(video)
      }
      if (video.paused) video.play().catch(() => undefined) // the still stays
      else show()
    }
    const hide = () => {
      delete layer.dataset.show
      window.clearTimeout(reset)
      reset = window.setTimeout(() => {
        if (!video) return
        video.pause()
        video.currentTime = 0
      }, FADE)
    }

    const enter = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      window.clearTimeout(intent)
      intent = window.setTimeout(() => {
        on = true
        play()
      }, INTENT)
    }
    const leave = () => {
      window.clearTimeout(intent)
      on = false
      hide()
    }
    const bend = () => (flat() ? play() : hide())

    card.addEventListener('pointerenter', enter)
    card.addEventListener('pointerleave', leave)
    card.addEventListener('cardbend', bend)
    return () => {
      window.clearTimeout(intent)
      window.clearTimeout(reset)
      card.removeEventListener('pointerenter', enter)
      card.removeEventListener('pointerleave', leave)
      card.removeEventListener('cardbend', bend)
      delete card.dataset.videoOn
      delete layer.dataset.show
      video?.remove()
    }
  }, [webm, mp4])

  return <span ref={ref} className="card-video" aria-hidden="true" />
}
