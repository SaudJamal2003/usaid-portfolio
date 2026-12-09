/* The work grid's bend: as a card nears the top or bottom of the screen it
   curves away and flares out, like a sheet round a cylinder, and blurs.
   The middle of the screen stays flat and sharp.

   A vertical port of the carousel's lens (home/work/lensRenderer.ts): the
   same distance-into-the-lens `s`, the same s^2 onset, the same squeeze
   that maps the screen edge to itself, the same mip-biased blur taps, the
   same cover crop and rounded corners, and the same one-texture-per-frame
   upload queue. Turned a quarter: it runs along y, mirrored top and bottom,
   and the flare is sideways.

   The DOM stays the page. Only each card's picture is drawn here, on one
   canvas over the grid; the <img> goes to opacity 0 once its picture is on
   the canvas, and anything that fails leaves it showing. Markup contract
   (shared/WorkMasonry.tsx, on the home page and /work):
     data-fx          the box the picture fills, with its <img> inside
     data-fx-frame    the card's frame, faded out as the card bends
     data-fx-above    chips and pills, kept over the canvas
   A card with a hover video (data-video-on, shared/CardVideo.tsx) is told
   when it is not flat (data-video-bent and a "cardbend" event). Hovered and
   only a little into the lens, it eases flat so its video can play.

   Loaded by shared/WorkGrid.tsx after the load event, in its own chunk. */
import { Mesh, Plane, Program, Renderer, Texture, Transform } from 'ogl'
import { addFrameTask } from '../../../lib/frameLoop'
import { BEND } from './bendConfig'

const vertex = /* glsl */ `
attribute vec3 position;
attribute vec2 uv;

uniform vec2 uCanvas;    // canvas size, CSS px
uniform vec4 uRect;      // picture: left, top (canvas px, y down), width, height
uniform float uTop;      // the canvas's top in the viewport, px
uniform float uViewH;    // viewport height, px
uniform float uCentre;   // the grid's middle, canvas px
uniform float uHalf;     // half the grid's width, px
uniform float uEdge;     // where the lens starts, fraction of the half-height
uniform float uSqueeze;  // bendStrength
uniform float uFlare;    // px outward at the grid's sides, at the screen edge
uniform float uEase;
uniform float uStrength; // 0 flat, 1 full (focus, touch)
uniform float uProbe;    // bends everything, for the speed test

varying vec2 vLocal;
varying float vEdge;

void main() {
  vec2 local = position.xy * uRect.zw;
  float x = uRect.x + uRect.z * 0.5 + local.x;
  float y = uRect.y + uRect.w * 0.5 - local.y;
  float u = (y + uTop) / (uViewH * 0.5) - 1.0;   // -1 top edge, 1 bottom
  float au = abs(u);

  float span = max(1.0 - uEdge, 0.001);
  float d = max(au - uEdge, 0.0);
  float s = max(min(d / span, 1.0), uProbe);

  float bend = pow(s, uEase) * uStrength;
  // Squeeze without moving the screen edge: s^2(1 - s) is 0 where the lens
  // starts and 0 again at the edge.
  float moved = au;
  if (d > 0.0 && d < span) moved = au + uSqueeze * uStrength * span * s * s * (1.0 - s);

  float outY = (sign(u) * moved + 1.0) * uViewH * 0.5 - uTop;
  float outX = uCentre + (x - uCentre) * (1.0 + uFlare * bend / uHalf);

  vLocal = local;
  vEdge = s * s * (3.0 - 2.0 * s) * uStrength;
  gl_Position = vec4(outX / uCanvas.x * 2.0 - 1.0, 1.0 - outY / uCanvas.y * 2.0, 0.0, 1.0);
}
`

const fragment = /* glsl */ `
precision highp float;

uniform sampler2D tMap;
uniform vec4 uRect;
uniform vec2 uImage;     // texture size, px
uniform float uRadius;
uniform float uBlur;     // blur at the screen edge, CSS px
uniform float uDim;      // 1, or less while hovered
uniform float uAlpha;    // the card's own opacity, as it fades in

varying vec2 vLocal;
varying float vEdge;

vec3 tap(vec2 uv, float bias) {
  return texture2D(tMap, clamp(uv, 0.0, 1.0), bias).rgb;
}

void main() {
  vec2 size = uRect.zw;
  vec2 cuv = vLocal / size + 0.5;
  // object-fit: cover, centred.
  float cardAspect = size.x / size.y;
  float imageAspect = uImage.x / uImage.y;
  vec2 scale = imageAspect > cardAspect
    ? vec2(cardAspect / imageAspect, 1.0)
    : vec2(1.0, imageAspect / cardAspect);
  vec2 uv = cuv * scale + (1.0 - scale) * 0.5;

  float blurPx = uBlur * vEdge;
  vec3 color;
  if (blurPx < 0.35) {
    color = tap(uv, 0.0);
  } else {
    vec2 r = blurPx * scale / size;
    float bias = log2(max(1.0, blurPx * 0.5));
    vec3 sum = tap(uv, bias) * 2.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.785398;
      vec2 dir = vec2(cos(a), sin(a));
      vec2 dir2 = vec2(cos(a + 0.392699), sin(a + 0.392699));
      sum += tap(uv + dir * r, bias);
      sum += tap(uv + dir2 * r * 0.5, bias) * 1.5;
    }
    color = sum / 22.0;
  }

  // Rounded corners, on the unbent card so they bend with it.
  vec2 q = abs(vLocal) - size * 0.5 + uRadius;
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  gl_FragColor = vec4(color * uDim, clamp(0.5 - dist, 0.0, 1.0) * uAlpha);
}
`

/** The largest texture: never the 1600 files. */
const MAX_TEXTURE = 1200
/** Canvas drawn beyond the screen, so a fling never shows its edge. */
const MARGIN = 160
/** The image's brightness under the "coming soon" hover (as index.css). */
const HOVER_DIM = 0.92
/** How far into the lens (0 to 1) a hovered card may be and still be eased
    flat for its video; further in, it bends and shows its still. */
const VIDEO_NEAR = 0.2

type Item = {
  box: HTMLElement
  img: HTMLImageElement
  card: HTMLElement
  frame: HTMLElement | null
  above: HTMLElement[]
  mesh: Mesh
  /** The image's srcset, which names its picture. */
  key: string
  uploaded: boolean
  live: boolean
  dim: number
  /** 0 as scrolled, 1 held flat under its video. */
  flat: number
}

/** A card image's texture. Kept by image, not by card, so a card rebuilt by
    a filter draws at once with nothing to fetch or upload again. */
type Picture = { texture: Texture; size: [number, number]; asked: boolean; ready: boolean }

const keyOf = (img: HTMLImageElement) => img.getAttribute('srcset') || img.getAttribute('src') || ''

/** The file to draw from: the page's own, unless that is too large or too
    small for this screen. */
function sourceFor(img: HTMLImageElement) {
  const set = img.srcset
    .split(',')
    .map((part) => part.trim().split(/\s+/))
    .filter(([, w]) => w?.endsWith('w'))
    .map(([url, w]) => ({ url: new URL(url, location.href).href, w: parseInt(w, 10) }))
    .filter((s) => s.w <= MAX_TEXTURE)
    .sort((a, b) => a.w - b.w)
  if (!set.length) return img.currentSrc || img.src
  const need = img.clientWidth * Math.min(window.devicePixelRatio || 1, 2)
  const current = set.find((s) => s.url === img.currentSrc)
  const largest = set[set.length - 1]
  if (current && (current.w >= need * 0.9 || current === largest)) return current.url
  return (set.find((s) => s.w >= need) ?? largest).url
}

async function bitmapFor(img: HTMLImageElement, url: string) {
  let from: ImageBitmapSource = img
  let width = img.naturalWidth
  if (url !== (img.currentSrc || img.src)) {
    const response = await fetch(url)
    if (!response.ok) throw new Error(url)
    from = await response.blob()
    width = 0
  }
  return createImageBitmap(from, {
    imageOrientation: 'flipY',
    ...(width > MAX_TEXTURE && { resizeWidth: MAX_TEXTURE, resizeQuality: 'high' as const }),
  })
}

/** A graphics card, not a software stand-in. */
function hardwareWebGL() {
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
  if (!gl) return false
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return !/swiftshader|llvmpipe|software|basic render/i.test(name)
}

export function startBend(root: HTMLElement): () => void {
  if (!hardwareWebGL()) {
    root.dataset.bend = 'off:no-webgl'
    return () => undefined
  }

  const strength = window.matchMedia('(pointer: coarse)').matches ? BEND.touch : 1
  const flare = Math.min(BEND.flare, BEND.bleed)
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const renderer = new Renderer({ dpr, alpha: true, antialias: true, powerPreference: 'high-performance' })
  const gl = renderer.gl
  gl.clearColor(0, 0, 0, 0)
  const canvas = gl.canvas as HTMLCanvasElement
  const scene = new Transform()
  // x is linear across the picture, so one column; the rows make the curve.
  const geometry = new Plane(gl, { width: 1, height: 1, widthSegments: 1, heightSegments: 64 })

  const host = document.createElement('div')
  host.className = 'work-fx-host'
  host.setAttribute('aria-hidden', 'true')
  host.style.left = host.style.right = `${-BEND.bleed}px`
  // Hidden until the speed test passes.
  host.style.opacity = '0'
  canvas.style.cssText = 'position:absolute;left:0;top:0;display:block'
  host.append(canvas)
  root.append(host)
  root.dataset.bend = 'probing'

  let items: Item[] = []
  const pending: (() => void)[] = []
  const pictures = new Map<string, Picture>()
  let disposed = false
  let onScreen = true
  let lastActivity = performance.now()
  let probe: { start: number; frames: number; skip: number } | null = null
  let tested = false

  const task = addFrameTask((now) => frame(now))
  const wake = () => {
    if (disposed || document.hidden) return
    lastActivity = performance.now()
    if (onScreen) task.wake()
  }

  function setBent(card: HTMLElement, bent: boolean) {
    if ((card.dataset.videoBent !== undefined) === bent) return
    if (bent) card.dataset.videoBent = ''
    else delete card.dataset.videoBent
    card.dispatchEvent(new Event('cardbend'))
  }

  function release(item: Item) {
    setBent(item.card, false)
    delete item.box.dataset.fxLive
    item.frame?.removeAttribute('data-fx-bent')
    for (const el of item.above) el.style.translate = ''
    item.mesh.setParent(null)
  }

  function pictureFor(key: string) {
    let picture = pictures.get(key)
    if (!picture) {
      const texture = new Texture(gl, { flipY: false, generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR, magFilter: gl.LINEAR })
      picture = { texture, size: [1, 1], asked: false, ready: false }
      pictures.set(key, picture)
    }
    return picture
  }

  function attach(item: Item, picture: Picture) {
    item.mesh.program.uniforms.uImage.value = picture.size
    item.mesh.setParent(scene)
    item.uploaded = true
  }

  function scan() {
    const boxes = [...root.querySelectorAll<HTMLElement>('[data-fx]')].filter((box) => box.querySelector('img'))
    items = items.filter((item) => {
      const keep = boxes.includes(item.box) && item.box.querySelector('img') === item.img && keyOf(item.img) === item.key
      if (!keep) release(item)
      return keep
    })
    for (const box of boxes) {
      if (items.some((item) => item.box === box)) continue
      const img = box.querySelector('img')!
      const card = box.closest<HTMLElement>('li, article') ?? box
      const key = keyOf(img)
      const picture = pictureFor(key)
      const program = new Program(gl, {
        vertex,
        fragment,
        transparent: true,
        cullFace: false,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tMap: { value: picture.texture },
          uCanvas: { value: [1, 1] },
          uRect: { value: [0, 0, 1, 1] },
          uTop: { value: 0 },
          uViewH: { value: 1 },
          uCentre: { value: 0 },
          uHalf: { value: 1 },
          uEdge: { value: 1 - 2 * BEND.edgeZone },
          uSqueeze: { value: BEND.bendStrength },
          uFlare: { value: flare },
          uEase: { value: BEND.easing },
          uStrength: { value: strength },
          uProbe: { value: 0 },
          uImage: { value: [1, 1] },
          uRadius: { value: 0 },
          uBlur: { value: BEND.blurStrength * strength },
          uDim: { value: 1 },
          uAlpha: { value: 1 },
        },
      })
      const item: Item = {
        box,
        img,
        card,
        frame: box.closest<HTMLElement>('[data-fx-frame]'),
        above: [...card.querySelectorAll<HTMLElement>('[data-fx-above]')],
        mesh: new Mesh(gl, { geometry, program }),
        key,
        uploaded: false,
        live: false,
        dim: 1,
        flat: 0,
      }
      if (picture.ready) attach(item, picture)
      items.push(item)
    }
    wake()
  }

  /** Fetch and decode a card's picture once it is near the screen. */
  function load(item: Item) {
    const { img, key } = item
    const picture = pictureFor(key)
    if (picture.asked || !img.complete || !img.naturalWidth) return
    picture.asked = true
    bitmapFor(img, sourceFor(img))
      .then((bitmap) => {
        if (disposed) return bitmap.close()
        pending.push(() => {
          picture.texture.image = bitmap as unknown as HTMLImageElement
          picture.size = [bitmap.width, bitmap.height]
          picture.ready = true
          for (const other of items) if (other.key === key) attach(other, picture)
        })
        wake()
      })
      .catch(() => {
        /* The page's own image stays. */
      })
  }

  function dispose(reason?: string) {
    if (disposed) return
    disposed = true
    task.remove()
    cleanups.forEach((fn) => fn())
    items.forEach(release)
    items = []
    for (const { texture } of pictures.values()) gl.deleteTexture(texture.texture)
    pictures.clear()
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    host.remove()
    if (reason) root.dataset.bend = `off:${reason}`
    else delete root.dataset.bend
  }

  /** The share of the lens a point at viewport y is into, 0..1. */
  function into(y: number, viewH: number) {
    const u = y / (viewH / 2) - 1
    const edge = 1 - 2 * BEND.edgeZone
    return { u, s: Math.min(1, Math.max(0, (Math.abs(u) - edge) / (1 - edge))) }
  }

  function frame(now: number) {
    if (disposed) return false
    // One new texture per frame.
    pending.shift()?.()

    const viewH = window.innerHeight
    const rootBox = root.getBoundingClientRect()
    const width = rootBox.width + 2 * BEND.bleed
    const height = Math.round(Math.min(rootBox.height, viewH + 2 * MARGIN))
    const top = Math.round(Math.max(0, Math.min(rootBox.height - height, -rootBox.top - MARGIN)))
    if (Math.round(renderer.width) !== Math.round(width) || renderer.height !== height) renderer.setSize(width, height)
    canvas.style.transform = `translateY(${top}px)`
    const canvasTop = rootBox.top + top

    let dimming = false
    for (const item of items) {
      const box = item.box.getBoundingClientRect()
      if (box.bottom > -viewH && box.top < 2 * viewH) load(item)
      if (!item.uploaded) continue
      const visible = box.bottom > canvasTop && box.top < canvasTop + height
      item.mesh.visible = visible
      if (!visible) continue

      // A card with keyboard focus lies flat wherever it is.
      const focused = item.card.matches(':focus-visible') || !!item.card.querySelector(':focus-visible')
      let k = focused ? 0 : strength
      const video = item.card.dataset.videoOn !== undefined
      if (video) {
        const raw = Math.max(into(box.top, viewH).s, into(box.bottom, viewH).s) ** BEND.easing
        const near = raw < VIDEO_NEAR
        const want = near && item.card.matches(':hover') ? 1 : 0
        item.flat += (want - item.flat) * 0.25
        if (Math.abs(want - item.flat) < 0.02) item.flat = want
        else dimming = true
        k *= 1 - item.flat
        if (tested) setBent(item.card, !near || raw * k > 0.002)
      }
      const hover = !video && item.card.classList.contains('card-soon') && item.card.matches(':hover') && window.matchMedia('(hover: hover)').matches
      const target = hover ? HOVER_DIM : 1
      item.dim += (target - item.dim) * 0.25
      if (Math.abs(target - item.dim) < 0.003) item.dim = target
      else dimming = true

      const u = item.mesh.program.uniforms
      u.uCanvas.value = [width, height]
      u.uRect.value = [box.left - rootBox.left + BEND.bleed, box.top - canvasTop, box.width, box.height]
      u.uTop.value = canvasTop
      u.uViewH.value = viewH
      u.uCentre.value = width / 2
      u.uHalf.value = rootBox.width / 2
      u.uStrength.value = k
      u.uBlur.value = BEND.blurStrength * k
      u.uProbe.value = probe ? 0.7 : 0
      u.uDim.value = item.dim
      // A filter slides and fades cards (WorkFilter.tsx): follow them.
      const moving = item.card.getAnimations().length > 0
      // Nor drawn before it has been revealed (lib/scrollEffects).
      u.uAlpha.value = item.card.dataset.reveal ? 0 : moving ? Number(getComputedStyle(item.card).opacity) : 1
      if (moving) dimming = true
      const radius = parseFloat(getComputedStyle(item.box).borderTopLeftRadius) || (item.frame ? parseFloat(getComputedStyle(item.frame).borderTopLeftRadius) : 0)
      u.uRadius.value = radius

      if (!tested) continue
      // The frame fades as the card's nearer end enters the lens; chips and
      // pills ride along by a few px, never distorted.
      const bent = Math.max(into(box.top, viewH).s, into(box.bottom, viewH).s) ** BEND.easing * k
      if (item.frame) {
        if (bent > 0.001) {
          item.frame.dataset.fxBent = ''
          item.frame.style.setProperty('--fx-keep', `${Math.round(Math.max(0, 1 - bent * 4) * 100)}%`)
        } else item.frame.removeAttribute('data-fx-bent')
      }
      for (const el of item.above) {
        const at = el.getBoundingClientRect()
        const { u: side, s } = into(at.top + at.height / 2, viewH)
        const b = s ** BEND.easing * k
        const dx = ((at.left + at.width / 2 - (rootBox.left + rootBox.width / 2)) / (rootBox.width / 2)) * flare * b
        const dy = Math.sign(side) * BEND.bendStrength * k * BEND.edgeZone * s * s * (1 - s) * viewH
        const clamp = (v: number) => Math.max(-4, Math.min(4, v))
        el.style.translate = b > 0.001 ? `${clamp(dx).toFixed(1)}px ${clamp(dy).toFixed(1)}px` : ''
      }
    }
    renderer.render({ scene })

    if (tested) {
      // Hand over from the page's image once its picture has been drawn.
      for (const item of items) {
        if (item.uploaded && !item.live && item.mesh.visible) {
          item.live = true
          item.box.dataset.fxLive = ''
        }
      }
    } else if (!probe) {
      if (items.some((item) => item.uploaded) && !pending.length) probe = { start: 0, frames: 0, skip: 5 }
    } else if (probe.skip > 0) {
      probe.skip -= 1
      probe.start = now
    } else {
      probe.frames += 1
      const elapsed = now - probe.start
      if (elapsed >= BEND.probeMs) {
        const fps = (probe.frames * 1000) / elapsed
        probe = null
        if (fps < BEND.minFps) {
          dispose('slow')
          return false
        }
        tested = true
        host.style.opacity = ''
        root.dataset.bend = 'on'
        // Keep drawing: the next frames hand the images over.
        lastActivity = now
      }
    }

    return !tested ? items.length > 0 : pending.length > 0 || dimming || now - lastActivity < BEND.settleMs
  }

  const cleanups: (() => void)[] = []
  const on = (target: EventTarget, type: string, fn: () => void, options?: AddEventListenerOptions) => {
    target.addEventListener(type, fn, options)
    cleanups.push(() => target.removeEventListener(type, fn, options))
  }
  on(window, 'scroll', wake, { passive: true })
  on(window, 'resize', wake, { passive: true })
  on(root, 'load', wake, { capture: true })
  on(root, 'pointerover', wake)
  on(root, 'pointerout', wake)
  on(root, 'focusin', wake)
  on(root, 'focusout', wake)
  on(document, 'visibilitychange', () => {
    // A hidden tab gets no frames, which would fail the speed test.
    probe = null
    wake()
  })
  on(canvas, 'webglcontextlost', () => dispose('context-lost'))
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  on(reduced, 'change', () => reduced.matches && dispose('reduced-motion'))

  const resized = new ResizeObserver(wake)
  resized.observe(root)
  const seen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    if (onScreen) wake()
  })
  seen.observe(root)
  // React rebuilding a card (a filter, the preview link), or a swapped image.
  const changed = new MutationObserver((records) => {
    if (records.some((r) => r.target !== host && !host.contains(r.target) && (r.type === 'childList' || r.attributeName !== 'style'))) {
      scan()
      // Drawn before the browser paints, so a rebuilt card never shows flat
      // for a frame and no old position is left on the canvas.
      if (tested && onScreen && !document.hidden) frame(performance.now())
    }
  })
  changed.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['src', 'srcset', 'data-reveal'] })
  const themed = new MutationObserver(wake)
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-mode'] })
  cleanups.push(
    () => resized.disconnect(),
    () => seen.disconnect(),
    () => changed.disconnect(),
    () => themed.disconnect(),
  )
  void document.fonts?.ready.then(wake)

  scan()
  return () => dispose()
}
