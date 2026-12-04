/* Draws the carousel's cards onto one canvas, bent through a fixed lens at the
   left and right edges of the screen ("the inside of a cylinder"), and
   frosted out toward those edges.

   Everything is driven by one screen-space quantity, the distance into the
   lens `s`: 0 across the flat middle (at least half the screen, and always
   the whole active card), rising to 1 at the screen edge. From it:
   - the surface gets taller toward the edge (top edge curving up, bottom
     edge curving down, like the inside wall of a cylinder),
   - it's squeezed slightly sideways, as if turning toward the viewer,
   - and the cover blurs (mip-biased taps, so it stays cheap).
   Side cards stay fully opaque and run off the screen edge.
   A card crossing into the lens is therefore half flat, half bent.

   This module is loaded with a dynamic import, so OGL never lands in the
   main bundle. */
import { Mesh, Plane, Program, Renderer, Texture, Transform } from 'ogl'
import { COVER_ZOOM } from './carouselEngine'

const vertex = /* glsl */ `
attribute vec3 position;
attribute vec2 uv;

uniform vec2 uViewport;  // canvas size, CSS px
uniform vec2 uSize;      // card size, CSS px
uniform float uX;        // card centre, CSS px right of the canvas centre
uniform float uOffsetY;  // card centre, CSS px above the canvas centre
uniform float uEdge;     // where the lens starts, as a fraction of the half-width
uniform float uFlare;    // extra height at the screen edge (0.22 = 22% taller)
uniform float uSqueeze;  // horizontal scale at the screen edge (1 = none)
uniform float uWiden;    // this card's width scale, to close gaps at the edge

varying vec2 vUv;
varying vec2 vLocal;
varying float vEdge;

void main() {
  vec2 local = position.xy * uSize;
  float u = (uX + local.x * uWiden) / (uViewport.x * 0.5);
  float au = abs(u);

  float span = max(1.0 - uEdge, 0.001);
  float d = max(au - uEdge, 0.0);
  float s = min(d / span, 1.0);

  // The bend follows s^2: zero slope where it starts (no kink against the
  // flat middle) and steepening toward the screen edge, which is what makes
  // the top and bottom edges read as curves. A smoothstep would ease out
  // again at the edge and flatten them into straight trapezoid sides.
  float bend = s * s;
  float flare = 1.0 + uFlare * bend;

  // Squeeze toward the edge without moving it: the offset s^2(1 - s) is 0
  // where the lens starts (with zero slope) and 0 again at the screen edge,
  // so the screen edge maps to itself and side cards always reach it. Its
  // slope there is (1 - c), the squeeze. Past the edge nothing changes.
  float c = 1.0 - uSqueeze;
  float x = au;
  if (d > 0.0 && d < span) x = au + c * span * s * s * (1.0 - s);

  vUv = uv;
  vLocal = local;
  // The blur uses a smoothstep of the same distance.
  vEdge = s * s * (3.0 - 2.0 * s);
  gl_Position = vec4(
    sign(u) * x,
    (local.y * flare + uOffsetY) / (uViewport.y * 0.5),
    0.0,
    1.0
  );
}
`

const fragment = /* glsl */ `
precision highp float;

uniform sampler2D tMap;
uniform vec2 uSize;
uniform vec2 uImage;     // texture size, px
uniform vec2 uFocus;     // object-position, 0..1 from the top-left
uniform float uZoom;     // > 1 leaves room for the parallax shift
uniform float uShift;    // parallax, in texture units
uniform vec3 uBg;
uniform float uLoaded;
uniform float uRadius;
uniform float uMat;      // the paper mat around the cover, CSS px
uniform vec3 uPaper;     // the mat (--surface)
uniform vec3 uInk;       // the frame lines (--ink-line)
uniform float uLines;    // 1 draws the frame lines (sketch), 0 none (--card-lines)
uniform float uBlur;     // blur at the screen edge, CSS px
uniform float uMinBlur;  // blur everywhere on this card (NDA covers), CSS px

varying vec2 vUv;
varying vec2 vLocal;
varying float vEdge;

vec3 tap(vec2 uv, float bias) {
  return texture2D(tMap, clamp(uv, 0.0, 1.0), bias).rgb;
}

void main() {
  // The cover sits inside a paper mat, as in the HTML card (.paper-mat).
  vec2 inner = uSize - 2.0 * uMat;
  vec2 p = vLocal + uSize * 0.5;            // 0..uSize, y up
  vec2 cuv = (p - uMat) / inner;            // the cover's own 0..1
  // object-fit: cover, then zoomed in about the focus point.
  float cardAspect = inner.x / inner.y;
  float imageAspect = uImage.x / uImage.y;
  vec2 scale = imageAspect > cardAspect
    ? vec2(cardAspect / imageAspect, 1.0)
    : vec2(1.0, imageAspect / cardAspect);
  scale /= uZoom;
  // The texture is uploaded flipped, so v runs bottom-to-top.
  vec2 focus = vec2(uFocus.x, 1.0 - uFocus.y);
  vec2 uv = cuv * scale + (1.0 - scale) * focus + vec2(uShift, 0.0);

  // Frosted edge. Blur grows with e^2, so the inner part of a side card
  // stays nearly sharp and the blur gathers toward the screen edge.
  float blurPx = max(uBlur * vEdge * vEdge, uMinBlur);
  vec3 color;
  if (blurPx < 0.35) {
    color = tap(uv, 0.0);
  } else {
    vec2 r = blurPx * scale / inner;           // blur radius, texture units
    float bias = log2(max(1.0, blurPx * 0.5)); // pre-blur from a smaller mip
    vec3 sum = tap(uv, bias) * 2.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.785398;           // 45 degree steps
      vec2 dir = vec2(cos(a), sin(a));
      vec2 dir2 = vec2(cos(a + 0.392699), sin(a + 0.392699));
      sum += tap(uv + dir * r, bias);
      sum += tap(uv + dir2 * r * 0.5, bias) * 1.5;
    }
    color = sum / 22.0;
  }
  color = mix(uBg, color, uLoaded);

  // Outside the cover: the mat. A hairline of ink at the card's edge (the
  // frame) and a fainter one where the mat meets the cover.
  vec2 dOut = min(p, uSize - p);
  float toEdge = min(dOut.x, dOut.y);
  vec2 dIn = max(vec2(uMat) - p, p - (uSize - vec2(uMat)));
  float outside = max(dIn.x, dIn.y);
  if (outside > 0.0) color = uPaper;
  float frame = 1.0 - smoothstep(0.6, 1.4, toEdge);
  float keyline = 1.0 - smoothstep(0.4, 1.2, abs(outside));
  color = mix(color, uInk, max(frame * 0.6, keyline * 0.35) * uLines);

  // Rounded corners, measured on the unbent card so they bend with it.
  vec2 q = abs(vLocal) - uSize * 0.5 + uRadius;
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float alpha = clamp(0.5 - dist, 0.0, 1.0);

  gl_FragColor = vec4(color, alpha);
}
`

export type LensCard = {
  /** Fallback file, fetched only if the page's own <img> can't be used. */
  src: string
  /** The page's <img> of this cover: its pixels become the texture, so the
      cover is downloaded once, in whichever format the <picture> chose. */
  image?: () => HTMLImageElement | undefined
  focus: { x: number; y: number }
  /** Crop zoom inside the card; COVER_ZOOM unless the cover needs more. */
  zoom: number
  /** NDA: the cover is drawn blurred everywhere, never sharp. */
  nda: boolean
}

export type LensFrame = {
  /** Canvas size, CSS px. */
  width: number
  height: number
  cardWidth: number
  cardHeight: number
  /** Card centre, CSS px above the canvas centre. */
  offsetY: number
  /** Each card's centre, CSS px right of the canvas centre, in card order. */
  offsets: number[]
  /** Each card's distance from the centre in cards, for the parallax. */
  distances: number[]
  /** Each card's width scale (1 = as laid out). */
  widths: number[]
  edge: number
  flare: number
  squeeze: number
  blur: number
}

/* The parallax drifts the cover by at most the margin the default zoom
   leaves; covers zoomed further keep the extra margin as a safe crop. */
const MAX_SHIFT = (1 - 1 / COVER_ZOOM) / 2

/* The cover's pixels, flipped for WebGL. First choice is the page's own
   <img> once it has loaded (no second download); otherwise the file is
   fetched and decoded off the main thread where the browser can
   (createImageBitmap). Older browsers fall back to a plain image. */
function loaded(img: HTMLImageElement) {
  return new Promise<void>((resolve, reject) => {
    if (img.complete && img.naturalWidth > 0) return resolve()
    img.addEventListener('load', () => resolve(), { once: true })
    img.addEventListener('error', () => reject(new Error('cover failed')), { once: true })
  })
}

async function loadCover(card: LensCard) {
  const img = card.image?.()
  if (img) {
    try {
      await loaded(img)
      const bitmap = await createImageBitmap(img, { imageOrientation: 'flipY' })
      return { source: bitmap as unknown as HTMLImageElement, width: bitmap.width, height: bitmap.height, flipped: true }
    } catch {
      /* Fall through to fetching it. */
    }
  }
  const src = card.src
  try {
    const response = await fetch(src)
    const blob = await response.blob()
    const bitmap = await createImageBitmap(blob, { imageOrientation: 'flipY' })
    return { source: bitmap as unknown as HTMLImageElement, width: bitmap.width, height: bitmap.height, flipped: true }
  } catch {
    const image = new Image()
    image.decoding = 'async'
    image.src = src
    await image.decode()
    return { source: image, width: image.naturalWidth, height: image.naturalHeight, flipped: false }
  }
}

/** The paper mat's width around each cover in sketch mode, CSS px
    (--card-mat; .paper-mat matches). The default site has none. */
export const CARD_MAT = 16

/** A CSS colour token as 0..1 RGB, whatever its syntax (the 2D canvas
    normalises it). */
function tokenRgb(name: string): [number, number, number] {
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) return [1, 1, 1]
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#000'
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return [r / 255, g / 255, b / 255]
}

export class LensRenderer {
  readonly canvas: HTMLCanvasElement
  private renderer: Renderer
  private scene = new Transform()
  private meshes: Mesh[] = []
  private disposed = false
  /* Decoded covers waiting for their GPU upload: one per rendered frame, so
     the first frame of the carousel never stalls on four at once. */
  private pending: (() => void)[] = []
  private requestFrame: () => void
  private themeWatch: MutationObserver

  /** onCardReady fires once a card's cover is uploaded, so the HTML image
      underneath can be hidden. */
  constructor(cards: LensCard[], onCardReady: (index: number) => void, requestFrame: () => void) {
    this.requestFrame = requestFrame
    this.renderer = new Renderer({
      dpr: Math.min(window.devicePixelRatio || 1, 2),
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
    const gl = this.renderer.gl
    gl.clearColor(0, 0, 0, 0)
    this.canvas = gl.canvas as HTMLCanvasElement

    // Height is linear in y, so one row of segments bends exactly; the 64
    // columns are what make the curve smooth.
    const geometry = new Plane(gl, { width: 1, height: 1, widthSegments: 64, heightSegments: 1 })

    // Mat, frame and corners follow the theme and the mode: a paper mat
    // with ink lines in sketch, a plain rounded card on the default site
    // (the --card-* tokens, as .paper-mat in index.css).
    const recolour = () => {
      const paper = tokenRgb('--surface')
      const ink = tokenRgb('--ink-line')
      const style = getComputedStyle(document.documentElement)
      const number = (name: string, fallback: number) => {
        const value = parseFloat(style.getPropertyValue(name))
        return Number.isFinite(value) ? value : fallback
      }
      const mat = number('--card-mat', CARD_MAT)
      const radius = number('--card-radius', 4)
      const lines = number('--card-lines', 1)
      for (const mesh of this.meshes) {
        const u = mesh.program.uniforms
        u.uPaper.value = paper
        u.uBg.value = paper
        u.uInk.value = ink
        u.uMat.value = mat
        u.uRadius.value = radius
        u.uLines.value = lines
      }
      this.requestFrame()
    }
    this.themeWatch = new MutationObserver(recolour)
    this.themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-style', 'data-mode'] })
    queueMicrotask(recolour)

    cards.forEach((card, index) => {
      // Trilinear mipmaps: the blur reads pre-shrunk levels, so it stays a
      // handful of taps instead of a wide kernel.
      // Bitmaps arrive pre-flipped (WebGL ignores the flip flag for them); the
      // plain-image fallback turns flipY back on.
      const texture = new Texture(gl, {
        flipY: false,
        generateMipmaps: true,
        minFilter: gl.LINEAR_MIPMAP_LINEAR,
        magFilter: gl.LINEAR,
      })
      const program = new Program(gl, {
        vertex,
        fragment,
        transparent: true,
        cullFace: false,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tMap: { value: texture },
          uViewport: { value: [1, 1] },
          uSize: { value: [1, 1] },
          uX: { value: 0 },
          uOffsetY: { value: 0 },
          uEdge: { value: 0.6 },
          uFlare: { value: 0 },
          uSqueeze: { value: 1 },
          uWiden: { value: 1 },
          uBlur: { value: 0 },
          uMinBlur: { value: card.nda ? 24 : 0 },
          uImage: { value: [1, 1] },
          uFocus: { value: [card.focus.x, card.focus.y] },
          uZoom: { value: card.zoom },
          uShift: { value: 0 },
          uBg: { value: [1, 1, 1] },
          uLoaded: { value: 0 },
          uRadius: { value: 4 },
          uMat: { value: CARD_MAT },
          uLines: { value: 1 },
          uPaper: { value: [1, 1, 1] },
          uInk: { value: [0, 0, 0] },
        },
      })
      const mesh = new Mesh(gl, { geometry, program })
      mesh.setParent(this.scene)
      this.meshes.push(mesh)

      loadCover(card)
        .then(({ source, width, height, flipped }) => {
          if (this.disposed) return
          this.pending.push(() => {
            texture.flipY = !flipped
            texture.image = source
            program.uniforms.uImage.value = [width, height]
            program.uniforms.uLoaded.value = 1
            onCardReady(index)
          })
          this.requestFrame()
        })
        .catch(() => {
          /* Leave the solid card colour; the HTML image stays visible. */
        })
    })
  }

  /** Whether covers are still waiting to be uploaded. */
  get hasPending() {
    return this.pending.length > 0
  }

  render(frame: LensFrame) {
    if (this.disposed) return
    // At most one new texture per frame.
    this.pending.shift()?.()
    const { width, height } = frame
    if (this.renderer.width !== width || this.renderer.height !== height) {
      this.renderer.setSize(width, height)
    }
    const offscreen = width / 2 + (frame.cardWidth / 2) * 1.5
    this.meshes.forEach((mesh, i) => {
      const x = frame.offsets[i]
      // Skip cards wholly off screen.
      mesh.visible = Math.abs(x) < offscreen
      const u = mesh.program.uniforms
      u.uViewport.value = [width, height]
      u.uSize.value = [frame.cardWidth, frame.cardHeight]
      u.uX.value = x
      u.uOffsetY.value = frame.offsetY
      u.uEdge.value = frame.edge
      u.uFlare.value = frame.flare
      u.uSqueeze.value = frame.squeeze
      u.uWiden.value = frame.widths[i]
      u.uBlur.value = frame.blur
      const d = Math.max(-1, Math.min(1, frame.distances[i]))
      u.uShift.value = d * MAX_SHIFT
    })
    this.renderer.render({ scene: this.scene })
  }

  dispose() {
    this.disposed = true
    this.themeWatch.disconnect()
    this.renderer.gl.getExtension('WEBGL_lose_context')?.loseContext()
    this.canvas.remove()
  }
}
