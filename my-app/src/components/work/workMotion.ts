/* The /work page's motion, on desktop with motion allowed (768px and up,
   no reduced-motion preference). One task on the shared frame loop does
   all of it, in this order each frame:
   1. Lenis moves the page (smooth wheel scroll), so the canvas below is
      drawn in the same frame as the scroll and never trails it;
   2. each card's text fades as it enters the outer band of the viewport
      (the same 20% band the media bends in), and is full again in the
      middle; a card with keyboard focus inside stays full;
   3. videos play while centred or hovered, and pause otherwise and off
      screen.
   The pictures' bend is shared/WorkGrid's (workPlanes.ts, the page's own
   earlier bend, is no longer used). The task sleeps whenever nothing moves: no scroll and no smoothing left. Input, a scroll or a resize wakes it. */
import Lenis from 'lenis'
import { addFrameTask, type FrameTask } from '../../lib/frameLoop'

/** The text's fade band, as a share of the viewport's height. */
const BAND = 0.2
/** A video plays while its plate's centre is within this fraction of the
    viewport's height from the middle. */
const CENTRED = 0.25

export type MotionCard = {
  card: HTMLElement
  text: HTMLElement | null
  plate: HTMLElement
  video?: HTMLVideoElement
}

function bandAt(y: number, height: number) {
  const b = BAND * height
  const top = 1 - Math.min(1, Math.max(0, y / b))
  const bottom = Math.min(1, Math.max(0, (y - (height - b)) / b))
  const t = Math.max(top, bottom)
  return t * t * (3 - 2 * t)
}

export class WorkMotion {
  private task: FrameTask
  private lenis: Lenis
  private hovered = new Set<HTMLElement>()
  private cleanups: (() => void)[] = []

  private cards: MotionCard[]

  constructor(cards: MotionCard[]) {
    this.cards = cards
    this.lenis = new Lenis({ autoRaf: false, lerp: 0.1 })
    this.task = addFrameTask((now) => this.frame(now))

    const wake = () => this.task.wake()
    const on = <K extends keyof WindowEventMap>(target: Window, type: K, fn: () => void) => {
      target.addEventListener(type, fn, { passive: true })
      this.cleanups.push(() => target.removeEventListener(type, fn))
    }
    this.cleanups.push(this.lenis.on('virtual-scroll', wake))
    on(window, 'scroll', wake)
    on(window, 'resize', wake)

    for (const { card, video } of cards) {
      const enter = () => {
        this.hovered.add(card)
        wake()
      }
      const leave = () => {
        this.hovered.delete(card)
        wake()
      }
      card.addEventListener('pointerenter', enter)
      card.addEventListener('pointerleave', leave)
      card.addEventListener('focusin', wake)
      card.addEventListener('focusout', wake)
      video?.addEventListener('playing', wake)
      this.cleanups.push(() => {
        card.removeEventListener('pointerenter', enter)
        card.removeEventListener('pointerleave', leave)
        card.removeEventListener('focusin', wake)
        card.removeEventListener('focusout', wake)
        video?.removeEventListener('playing', wake)
      })
    }

    wake()
  }

  private frame(now: number) {
    this.lenis.raf(now)
    const height = window.innerHeight

    for (const { card, text, plate: media, video } of this.cards) {
      const box = card.getBoundingClientRect()
      const onScreen = box.bottom > 0 && box.top < height

      if (text) {
        const t = text.contains(document.activeElement) || card === document.activeElement ? 0 : this.textBand(text, height)
        const opacity = (1 - t).toFixed(3)
        if (text.style.opacity !== opacity) text.style.opacity = opacity
      }

      if (video) {
        const plate = media.getBoundingClientRect()
        const centred = Math.abs(plate.top + plate.height / 2 - height / 2) < height * CENTRED
        const play = onScreen && (centred || this.hovered.has(card))
        if (play && video.paused) void video.play().catch(() => undefined)
        if (!play && !video.paused) video.pause()
      }
    }

    const scrolling = this.lenis.isScrolling !== false || Math.abs(this.lenis.targetScroll - this.lenis.animatedScroll) > 0.5
    return scrolling
  }

  private textBand(text: HTMLElement, height: number) {
    const box = text.getBoundingClientRect()
    return bandAt(box.top + box.height / 2, height)
  }

  dispose() {
    this.task.remove()
    this.cleanups.forEach((fn) => fn())
    this.lenis.destroy()
    for (const { text, video } of this.cards) {
      if (text) text.style.opacity = ''
      video?.pause()
    }
  }
}
