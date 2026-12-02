/* Motion, input and per-frame layout for the case study carousel.

   Lives outside React on purpose: scrolling or dragging updates a handful of
   transforms and one canvas every frame, and none of that should re-render
   the component. React only hears about it when the card nearest the centre
   changes (onActiveChange), which drives the aria state, the indicator and
   the cursor label.

   Position is one number, `pos`, measured in cards: 0 centres the first
   project, 1 the second. Each card is drawn at its wrapped distance from
   `pos`, so the cards past either end show up again on the far side and the
   edges are never empty.

   Two modes:
   - pinned: the section is sticky and vertical page scroll drives `pos`
     (0 at the top of the wrapper, n-1 at the bottom). Lenis smooths the
     page; `pos` then eases toward the scroll target on top of that, and when
     scrolling stops the page settles on the nearest card. Drag, keys and
     clicks move the page scroll, so everything stays in one place.
   - free (prefers-reduced-motion): no pinning, no lens. A flat carousel that
     swipes, loops, and snaps quickly. */
import type Lenis from 'lenis'
import { addFrameTask, type FrameTask } from '../../../lib/frameLoop'
import type { LensCard, LensRenderer } from './lensRenderer'

export type EngineElements = {
  /** The tall scroll wrapper (pinned mode only). */
  wrapper: HTMLElement | null
  /** The pinned, full-viewport stage; the canvas fills it. */
  pin: HTMLElement
  /** The element that takes pointer and wheel input. */
  stage: HTMLElement
  canvasHost: HTMLElement
  slides: HTMLElement[]
  cards: HTMLElement[]
  images: HTMLImageElement[]
  captions: HTMLElement[]
  cursor: HTMLElement
}

export type EngineOptions = {
  cards: LensCard[]
  /** Pinned, scroll-driven mode with the WebGL lens; false = free mode. */
  pinned: boolean
  lenis: Lenis | null
  onActiveChange: (index: number) => void
}

/** How much the cover is enlarged inside its card, leaving room for the
    parallax drift. The HTML image and the WebGL texture both use it, so the
    two line up exactly. */
export const COVER_ZOOM = 1.08

/* Lens shape. Only the outer part of the screen bends; the middle (at least
   half the width, and always the whole active card) stays flat. `flare` is
   the extra height at the very edge, `blur` the blur there in CSS px. */
const LENS = {
  desktop: { flare: 0.22, squeeze: 0.9, blur: 14 },
  mobile: { flare: 0.08, squeeze: 0.96, blur: 8 },
}
const FLAT_MIN = 0.5

/* Per-frame ease of `pos` toward the scroll target, at 60fps. */
const FOLLOW = 0.09
/* Scroll has to sit still this long before the page settles on a card. */
const SETTLE_IDLE_MS = 160
const SETTLE_SECONDS = 0.7
const SNAP_MS_FREE = 260
const DRAG_THRESHOLD = 6
const WHEEL_SETTLE_MS = 140
const MOBILE_MAX = 767

const easeOutQuart = (t: number) => 1 - (1 - t) ** 4
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

type FreeSnap = { from: number; to: number; start: number }

export class CarouselEngine {
  private el: EngineElements
  private opts: EngineOptions
  private n: number
  private lenis: Lenis | null

  private pos = 0
  private lastDrawnPos = Number.NaN
  /* A task on the site's shared animation loop (src/lib/frameLoop.ts). */
  private task: FrameTask
  private lastFrame = 0
  private visible = true
  private dirty = true
  private activeIndex = 0

  // Geometry, CSS px, refreshed on resize.
  private width = 0
  private height = 0
  private cardWidth = 0
  private cardHeight = 0
  private cardCenterY = 0
  private spacing = 1
  private mobile = false
  private edge = 0.6
  private scrollRange = 1

  // Pinned mode.
  private lastScroll = Number.NaN
  private lastScrollChange = 0
  /** Card a settle (or key/click) is easing the page to, and the scroll
      position it asked for. Cleared when it arrives, when the person scrolls
      somewhere else mid-way, or at the deadline. */
  private settlingTo: number | null = null
  private settleY = 0
  private settleDeadline = 0

  // Free mode.
  private snap: FreeSnap | null = null
  private wheelTimer = 0

  // Pointer.
  private pressId: number | null = null
  private pressX = 0
  private pressPos = 0
  private dragging = false
  private suppressClick = false
  private samples: { x: number; t: number }[] = []
  private hover: { x: number; y: number } | null = null
  private labelShown = false

  private lens: LensRenderer | null = null
  private pendingReady: number[] = []
  private disposed = false
  private cleanups: (() => void)[] = []

  constructor(el: EngineElements, opts: EngineOptions) {
    this.el = el
    this.opts = opts
    this.lenis = opts.lenis
    this.n = el.slides.length
    this.task = addFrameTask((now) => this.frame(now))
    this.measure()
    this.bind()
    // Lenis animates only while it has somewhere to go; a wheel turn is what
    // gives it one, so that is what wakes the loop.
    if (this.lenis) {
      this.cleanups.push(this.lenis.on('virtual-scroll', () => this.start()))
    }
    this.start()
  }

  /* ---------------------------------------------------------------- public */

  next() {
    this.goToIndex(this.restingIndex() + 1)
  }

  prev() {
    this.goToIndex(this.restingIndex() - 1)
  }

  /** Brings card `index` to the centre. */
  goTo(index: number) {
    if (this.opts.pinned) {
      this.goToIndex(index)
    } else {
      // Free mode loops: go the short way round.
      const from = this.snap ? this.snap.to : this.pos
      this.snapFree(Math.round(from + this.wrap(index - from)))
    }
  }

  /** Starts WebGL. Resolves false when it isn't available, which leaves the
      flat HTML carousel in place. */
  async enableLens(): Promise<boolean> {
    if (!this.opts.pinned || this.lens || this.disposed) return false
    if (!supportsWebGL()) return false
    const { LensRenderer } = await import('./lensRenderer')
    if (this.disposed) return false
    try {
      this.lens = new LensRenderer(
        this.opts.cards,
        (index) => {
          this.pendingReady.push(index)
          this.dirty = true
          this.start()
        },
        // A decoded cover is waiting for upload: draw a frame for it.
        () => {
          this.dirty = true
          this.start()
        },
      )
    } catch {
      return false
    }
    const canvas = this.lens.canvas
    canvas.setAttribute('aria-hidden', 'true')
    canvas.style.display = 'block'
    canvas.addEventListener('webglcontextlost', this.onContextLost)
    this.el.canvasHost.appendChild(canvas)
    this.el.stage.dataset.lens = 'true'
    this.dirty = true
    this.start()
    return true
  }

  /** Pauses per-frame work while the section is off screen. Lenis still
      gets its frame: it smooths the whole page. */
  setVisible(visible: boolean) {
    this.visible = visible
    if (visible) this.dirty = true
    this.start()
  }

  dispose() {
    this.disposed = true
    this.task.remove()
    window.clearTimeout(this.wheelTimer)
    this.cleanups.forEach((fn) => fn())
    this.lens?.dispose()
    this.lens = null
  }

  /* ------------------------------------------------------------- geometry */

  private measure() {
    const { pin, cards, wrapper, slides } = this.el
    this.width = pin.clientWidth
    this.height = pin.clientHeight
    this.cardWidth = cards[0]?.offsetWidth ?? 0
    this.cardHeight = cards[0]?.offsetHeight ?? 0
    // Offsets, not rects: they ignore the per-frame transforms.
    let top = 0
    for (let node: HTMLElement | null = cards[0] ?? null; node && node !== pin; node = node.offsetParent as HTMLElement | null) {
      top += node.offsetTop
    }
    this.cardCenterY = slides.length ? top + this.cardHeight / 2 : this.height / 2
    this.mobile = this.width <= MOBILE_MAX
    // ~105px at 1400 wide (neighbours peek ~200px in), at most 140px.
    const gap = this.mobile ? 12 : Math.min(140, Math.round(this.width * 0.075))
    this.spacing = Math.max(1, this.cardWidth + gap)
    this.edge = this.width > 0 ? clamp(this.cardWidth / this.width, FLAT_MIN, 0.98) : 0.6
    this.scrollRange = wrapper ? Math.max(1, wrapper.offsetHeight - pin.offsetHeight) : 1

    this.dirty = true
    this.start()
  }

  /** Signed distance in (-n/2, n/2], the short way round. With fewer than
      three cards a wrapped copy would visibly jump, so they don't wrap. */
  private wrap(d: number) {
    const n = this.n
    if (n < 3) return d
    return ((((d + n / 2) % n) + n) % n) - n / 2
  }

  /** Where the carousel is heading, as a whole card. */
  private restingIndex() {
    if (this.opts.pinned) return this.settlingTo ?? Math.round(this.scrollTarget())
    return Math.round(this.snap ? this.snap.to : this.pos)
  }

  /* --------------------------------------------------------------- scroll */

  private wrapperTop() {
    const wrapper = this.el.wrapper
    return wrapper ? wrapper.getBoundingClientRect().top + window.scrollY : 0
  }

  private currentScroll() {
    return this.lenis ? this.lenis.animatedScroll : window.scrollY
  }

  /** Carousel position the page scroll currently asks for, 0..n-1. */
  private scrollTarget() {
    const wrapper = this.el.wrapper
    if (!wrapper) return this.pos
    const into = -wrapper.getBoundingClientRect().top
    return clamp(into / this.scrollRange, 0, 1) * (this.n - 1)
  }

  private scrollForPos(pos: number) {
    return this.wrapperTop() + (pos / Math.max(1, this.n - 1)) * this.scrollRange
  }

  private scrollToPos(pos: number, immediate: boolean) {
    const y = this.scrollForPos(pos)
    this.settleY = y
    if (this.lenis) {
      this.lenis.scrollTo(
        y,
        immediate
          ? { immediate: true, force: true }
          : { duration: SETTLE_SECONDS, easing: easeOutQuart, force: true },
      )
    } else {
      window.scrollTo({ top: y, behavior: immediate ? 'instant' : 'smooth' })
    }
  }

  private goToIndex(index: number) {
    if (!this.opts.pinned) {
      this.snapFree(index)
      return
    }
    const target = clamp(index, 0, this.n - 1)
    this.beginSettle(target)
    this.start()
  }

  private beginSettle(index: number) {
    this.settlingTo = index
    this.settleDeadline = performance.now() + SETTLE_SECONDS * 1000 + 400
    this.scrollToPos(index, false)
  }

  /* ---------------------------------------------------------------- input */

  private bind() {
    const { stage } = this.el
    const on = <K extends keyof HTMLElementEventMap>(
      target: HTMLElement | Window,
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
      options?: AddEventListenerOptions,
    ) => {
      target.addEventListener(type, fn as EventListener, options)
      this.cleanups.push(() => target.removeEventListener(type, fn as EventListener, options))
    }

    on(stage, 'pointerdown', this.onPointerDown)
    on(stage, 'pointermove', this.onPointerMove)
    on(stage, 'pointerup', this.onPointerUp)
    on(stage, 'pointercancel', this.onPointerCancel)
    on(stage, 'pointerleave', this.onPointerLeave)
    on(stage, 'wheel', this.onWheel, { passive: false })
    // Capture, so a drag's trailing click never reaches the card links.
    on(stage, 'click', this.onClick, { capture: true })
    on(stage, 'dragstart', (e) => e.preventDefault())
    on(window, 'scroll', this.onScroll, { passive: true, capture: true })

    const resize = new ResizeObserver(() => this.measure())
    resize.observe(this.el.pin)
    if (this.el.wrapper) resize.observe(this.el.wrapper)
    this.cleanups.push(() => resize.disconnect())
  }

  private onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    this.pressId = e.pointerId
    this.pressX = e.clientX
    this.dragging = false
    this.samples = [{ x: e.clientX, t: e.timeStamp }]
  }

  private onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      this.hover = { x: e.clientX, y: e.clientY }
      this.placeCursor()
    }
    if (this.pressId !== e.pointerId) return

    if (!this.dragging) {
      if (Math.abs(e.clientX - this.pressX) < DRAG_THRESHOLD) return
      // Only now take the pointer: capturing on press would retarget the
      // click of a plain tap away from the card link.
      this.dragging = true
      this.pressPos = this.pos
      this.pressX = e.clientX
      this.snap = null
      this.settlingTo = null
      this.el.stage.setPointerCapture(e.pointerId)
      this.el.stage.dataset.dragging = 'true'
      this.updateLabel()
      return
    }
    let pos = this.pressPos - (e.clientX - this.pressX) / this.spacing
    if (this.opts.pinned) {
      pos = clamp(pos, 0, this.n - 1)
      // Keep the page scroll under the finger too, so letting go leaves
      // scroll and carousel in the same place.
      this.scrollToPos(pos, true)
    }
    this.pos = pos
    this.samples.push({ x: e.clientX, t: e.timeStamp })
    if (this.samples.length > 6) this.samples.shift()
    this.dirty = true
    this.start()
  }

  private endDrag() {
    this.dragging = false
    delete this.el.stage.dataset.dragging
  }

  private onPointerUp = (e: PointerEvent) => {
    if (this.pressId !== e.pointerId) return
    this.pressId = null
    if (!this.dragging) return
    this.endDrag()
    this.suppressClick = true
    // A trailing click only follows within the same task; don't let the flag
    // leak onto the next real click.
    window.setTimeout(() => (this.suppressClick = false), 0)

    // Flick: project the release velocity a little way forward, then settle
    // on the nearest card, at most one card past where the drag ended.
    const first = this.samples[0]
    const last = this.samples[this.samples.length - 1]
    const velocity = (last.x - first.x) / Math.max(1, last.t - first.t) // px/ms
    const projected = this.pos - (velocity * 160) / this.spacing
    const nearest = Math.round(this.pos)
    this.goToIndex(clamp(Math.round(projected), nearest - 1, nearest + 1))
  }

  private onPointerCancel = (e: PointerEvent) => {
    if (this.pressId !== e.pointerId) return
    this.pressId = null
    if (this.dragging) {
      this.endDrag()
      this.goToIndex(Math.round(this.pos))
    }
  }

  private onPointerLeave = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    this.hover = null
    this.placeCursor()
  }

  private onClick = (e: MouseEvent) => {
    if (this.suppressClick) {
      e.preventDefault()
      e.stopPropagation()
      return
    }
    const slide = (e.target as HTMLElement).closest<HTMLElement>('[data-slide-index]')
    if (!slide) return
    const index = Number(slide.dataset.slideIndex)
    if (index !== this.activeIndex || !this.isSettled()) {
      // A side card: bring it to the centre instead of following its link.
      e.preventDefault()
      e.stopPropagation()
      this.goTo(index)
    }
    // The settled, centred card falls through to its own click handler.
  }

  private onWheel = (e: WheelEvent) => {
    // Vertical wheel belongs to the page (and, when pinned, already drives
    // the carousel through the scroll position).
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
    e.preventDefault()
    const scale = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? this.width : 1
    const cards = (e.deltaX * scale) / this.spacing

    if (this.opts.pinned) {
      // Sideways trackpad swipes move the page scroll by the matching amount.
      const perCard = this.scrollRange / Math.max(1, this.n - 1)
      const base = this.lenis ? this.lenis.targetScroll : window.scrollY
      const top = this.wrapperTop()
      const y = clamp(base + cards * perCard, top, top + this.scrollRange)
      this.settlingTo = null
      if (this.lenis) this.lenis.scrollTo(y, { force: true })
      else window.scrollTo({ top: y })
      this.start()
      return
    }

    this.snap = null
    this.pos += cards
    this.dirty = true
    this.start()
    // Trackpads keep sending decaying momentum events; settle once they stop.
    window.clearTimeout(this.wheelTimer)
    this.wheelTimer = window.setTimeout(() => this.snapFree(Math.round(this.pos)), WHEEL_SETTLE_MS)
  }

  /* Scrolling slides the carousel out from under a still mouse without any
     pointer event firing. Ask the document what's under the pointer now. */
  private onScroll = () => {
    this.start()
    if (!this.hover) return
    const under = document.elementFromPoint(this.hover.x, this.hover.y)
    if (!under || !this.el.stage.contains(under)) {
      this.hover = null
      this.placeCursor()
    }
  }

  /* --------------------------------------------------------------- motion */

  private snapFree(to: number) {
    window.clearTimeout(this.wheelTimer)
    this.snap = { from: this.pos, to, start: performance.now() }
    this.start()
  }

  private isSettled() {
    if (this.dragging) return false
    if (!this.opts.pinned) return this.snap === null
    return Math.abs(this.pos - Math.round(this.pos)) < 0.01
  }

  private start() {
    if (this.disposed) return
    // Only a dormant task restarts its clock; waking a running one is free.
    if (this.task.wake()) this.lastFrame = performance.now()
  }

  /** One frame of the carousel, called by the shared loop. Returns whether
      it still needs frames. */
  private frame(now: number): boolean {
    const dt = Math.min(64, Math.max(0, now - this.lastFrame))
    this.lastFrame = now
    this.lenis?.raf(now)

    let moving = false
    if (this.visible) {
      moving = this.opts.pinned ? this.stepPinned(now, dt) : this.stepFree(now)
      if (this.dirty || this.pos !== this.lastDrawnPos) {
        this.dirty = false
        this.lastDrawnPos = this.pos
        this.draw()
      }
    }

    // Keep going while Lenis is still easing a scroll or anything here
    // moves; otherwise sleep until input, a scroll or a resize wakes us.
    // A redraw only counts while on screen: dirty is cleared by drawing, and
    // setVisible(true) marks it again and wakes the loop.
    const lenisBusy =
      this.lenis !== null &&
      (this.lenis.isScrolling !== false || Math.abs(this.lenis.targetScroll - this.lenis.animatedScroll) > 0.5)
    return lenisBusy || moving || (this.visible && this.dirty)
  }

  /** Returns whether anything is still in motion. */
  private stepPinned(now: number, dt: number) {
    const target = this.scrollTarget()

    if (!this.dragging) {
      const k = 1 - (1 - FOLLOW) ** (dt / (1000 / 60))
      const next = this.pos + (target - this.pos) * k
      this.pos = Math.abs(target - next) < 0.0005 ? target : next
    }

    // Settle on the nearest card once the page stops moving inside the pin.
    const scroll = this.currentScroll()
    if (scroll !== this.lastScroll) {
      this.lastScroll = scroll
      this.lastScrollChange = now
    }
    if (this.settlingTo !== null) {
      const arrived = Math.abs(target - this.settlingTo) < 0.001
      // Scrolling again mid-settle replaces Lenis's target; let go of ours,
      // or no later settle would ever start.
      const overridden = this.lenis !== null && Math.abs(this.lenis.targetScroll - this.settleY) > 1
      if (arrived || overridden || now > this.settleDeadline) this.settlingTo = null
    }

    const inPin = target > 0 && target < this.n - 1
    const off = Math.abs(target - Math.round(target))
    const idle = now - this.lastScrollChange > SETTLE_IDLE_MS
    const userBusy = this.dragging || this.pressId !== null
    if (inPin && off > 0.002 && idle && !userBusy && this.settlingTo === null) {
      this.beginSettle(Math.round(target))
    }

    this.setActive(Math.round(clamp(this.pos, 0, this.n - 1)))
    return this.pos !== target || this.settlingTo !== null || (inPin && off > 0.002)
  }

  private stepFree(now: number) {
    const snap = this.snap
    if (snap) {
      const t = Math.min(1, (now - snap.start) / SNAP_MS_FREE)
      this.pos = snap.from + (snap.to - snap.from) * easeOutQuart(t)
      if (t >= 1) {
        // Fold back into [0, n) so the number never drifts off.
        this.pos = ((snap.to % this.n) + this.n) % this.n
        this.snap = null
      }
    }
    this.setActive(((Math.round(this.pos) % this.n) + this.n) % this.n)
    return this.snap !== null
  }

  private setActive(index: number) {
    if (index === this.activeIndex) return
    this.activeIndex = index
    this.opts.onActiveChange(index)
  }

  private draw() {
    const { slides, captions } = this.el
    const offsets: number[] = []
    const distances: number[] = []
    const widths: number[] = []
    const lensOn = this.lens !== null

    for (let i = 0; i < this.n; i++) {
      const d = this.wrap(i - this.pos)
      const x = d * this.spacing
      distances.push(d)
      offsets.push(x)
      widths.push(this.edgeWiden(x))
      slides[i].style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`

      // Neighbours sit at 20%; the centred caption comes up to full as its
      // card eases into place.
      const focus = Math.max(0, 1 - Math.abs(d) * 2)
      const caption = captions[i]
      caption.style.opacity = (0.2 + 0.8 * focus * focus).toFixed(3)
      if (lensOn) {
        // Frosted like the cards: blur grows as the caption leaves the centre.
        const blur = Math.min(1, Math.abs(d)) * 4
        caption.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : ''
      }
    }

    if (this.lens) {
      const shape = this.mobile ? LENS.mobile : LENS.desktop
      this.lens.render({
        width: this.width,
        height: this.height,
        cardWidth: this.cardWidth,
        cardHeight: this.cardHeight,
        offsetY: this.height / 2 - this.cardCenterY,
        offsets,
        distances,
        widths,
        edge: this.edge,
        flare: shape.flare,
        squeeze: shape.squeeze,
        blur: shape.blur,
      })
      // Hide an HTML cover only once its texture is actually on screen, so
      // the hand-over never shows a gap.
      for (const index of this.pendingReady.splice(0)) {
        this.el.images[index].style.opacity = '0'
      }
    }

    this.updateLabel()
  }

  /* Width scale for a card centred at x (px from the screen centre).

     As the cards slide, the gap between two of them eventually crosses the
     screen edge and would show the page through it. To keep the edges solid,
     a card out past the edge widens inward as the gap on its inner side
     approaches the edge, until the two cards meet just before the gap gets
     there. The ramp starts beyond where the gap sits at rest, so the resting
     layout is untouched; the stretch happens out in the heaviest blur. */
  private edgeWiden(x: number) {
    const half = this.width / 2
    if (half <= 0 || this.cardWidth <= 0) return 1
    const cardHalf = this.cardWidth / 2 / half // half-width, in half-screens
    const gap = (this.spacing - this.cardWidth) / half
    const gapCentre = Math.abs(x) / half - cardHalf - gap / 2
    const restGap = cardHalf + gap / 2
    const start = restGap + 0.03
    const end = Math.max(start + 0.05, 0.9)
    const t = Math.min(1, Math.max(0, (gapCentre - start) / (end - start)))
    // Fully closed: the inner edge moves in by the whole gap.
    return 1 + (gap / cardHalf) * t * t * (3 - 2 * t)
  }

  private onContextLost = (e: Event) => {
    e.preventDefault()
    this.lens?.dispose()
    this.lens = null
    delete this.el.stage.dataset.lens
    this.el.images.forEach((img) => (img.style.opacity = ''))
    this.el.captions.forEach((c) => (c.style.filter = ''))
    this.dirty = true
    this.start()
  }

  /* --------------------------------------------------------------- cursor */

  private placeCursor() {
    const { cursor } = this.el
    if (!this.hover) {
      cursor.dataset.visible = 'false'
      this.setLabel(false)
      return
    }
    cursor.dataset.visible = 'true'
    cursor.style.transform = `translate3d(${this.hover.x}px, ${this.hover.y}px, 0)`
    this.updateLabel()
  }

  /** The dot grows into the "Click me" label only over the settled,
      centred card. */
  private updateLabel() {
    if (!this.hover || !this.isSettled()) return this.setLabel(false)
    const rect = this.el.cards[this.activeIndex].getBoundingClientRect()
    const { x, y } = this.hover
    this.setLabel(x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom)
  }

  private setLabel(visible: boolean) {
    if (visible === this.labelShown) return
    this.labelShown = visible
    this.el.cursor.dataset.label = String(visible)
  }
}

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(gl)
  } catch {
    return false
  }
}
