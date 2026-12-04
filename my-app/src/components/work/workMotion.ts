/* The /work page's motion, on desktop with motion allowed (768px and up,
   no reduced-motion preference). One task on the shared frame loop does
   all of it, in this order each frame:
   1. Lenis moves the page (smooth wheel scroll), so the canvas below is
      drawn in the same frame as the scroll and never trails it;
   2. each card's text fades as it enters the outer band of the viewport
      (the same 20% band the media bends in), and is full again in the
      middle; a card with keyboard focus inside stays full;
   3. videos play while centred or hovered, and pause otherwise and off
      screen;
   4. the WebGL plates are drawn (workPlanes.ts, loaded on demand).
   The task sleeps whenever nothing moves: no scroll, no smoothing left, no
   video playing on screen. Input, a scroll or a resize wakes it. */
import Lenis from 'lenis'
import { addFrameTask, type FrameTask } from '../../lib/frameLoop'
import type { PlaneItem, WorkPlanes } from './workPlanes'

/** Same band as workPlanes.BAND, kept here so the text needs no WebGL. */
const BAND = 0.2
/** A video plays while its plate's centre is within this fraction of the
    viewport's height from the middle. */
const CENTRED = 0.25

export type MotionCard = {
  card: HTMLElement
  text: HTMLElement | null
  item: PlaneItem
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
  private planes: WorkPlanes | null = null
  private hovered = new Set<HTMLElement>()
  private cleanups: (() => void)[] = []
  private disposed = false

  private cards: MotionCard[]
  private canvasHost: HTMLElement

  constructor(cards: MotionCard[], canvasHost: HTMLElement) {
    this.cards = cards
    this.canvasHost = canvasHost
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

    for (const { card, item } of cards) {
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
      item.video?.addEventListener('playing', wake)
      this.cleanups.push(() => {
        card.removeEventListener('pointerenter', enter)
        card.removeEventListener('pointerleave', leave)
        card.removeEventListener('focusin', wake)
        card.removeEventListener('focusout', wake)
        item.video?.removeEventListener('playing', wake)
      })
    }

    void this.loadPlanes()
    wake()
  }

  private async loadPlanes() {
    try {
      const { WorkPlanes } = await import('./workPlanes')
      if (this.disposed) return
      this.planes = new WorkPlanes(
        this.cards.map((c) => c.item),
        () => this.task.wake(),
      )
      this.planes.canvas.className = 'size-full'
      this.canvasHost.append(this.planes.canvas)
      this.canvasHost.dataset.ready = ''
      this.task.wake()
    } catch {
      // No WebGL: the HTML plates stay, the text still fades.
    }
  }

  private frame(now: number) {
    this.lenis.raf(now)
    const height = window.innerHeight

    for (const { card, text, item } of this.cards) {
      const box = card.getBoundingClientRect()
      const onScreen = box.bottom > 0 && box.top < height

      if (text) {
        const t = text.contains(document.activeElement) || card === document.activeElement ? 0 : this.textBand(text, height)
        const opacity = (1 - t).toFixed(3)
        if (text.style.opacity !== opacity) text.style.opacity = opacity
      }

      const video = item.video
      if (video) {
        const plate = item.plate.getBoundingClientRect()
        const centred = Math.abs(plate.top + plate.height / 2 - height / 2) < height * CENTRED
        const play = onScreen && (centred || this.hovered.has(card))
        if (play && video.paused) void video.play().catch(() => undefined)
        if (!play && !video.paused) video.pause()
      }
    }

    const videoLive = this.planes ? this.planes.render(window.innerWidth, height) : false
    const scrolling = this.lenis.isScrolling !== false || Math.abs(this.lenis.targetScroll - this.lenis.animatedScroll) > 0.5
    // A playing video only needs frames to feed its texture.
    return scrolling || videoLive
  }

  private textBand(text: HTMLElement, height: number) {
    const box = text.getBoundingClientRect()
    return bandAt(box.top + box.height / 2, height)
  }

  dispose() {
    this.disposed = true
    this.task.remove()
    this.cleanups.forEach((fn) => fn())
    this.lenis.destroy()
    this.planes?.dispose()
    delete this.canvasHost.dataset.ready
    for (const { text, item } of this.cards) {
      if (text) text.style.opacity = ''
      item.video?.pause()
    }
  }
}
