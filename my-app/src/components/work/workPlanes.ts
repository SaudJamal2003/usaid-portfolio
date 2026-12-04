/* The /work page's media, drawn on one fixed canvas: each card's plate (the
   paper mat, its ink frame, the cover or video) is a plane laid exactly
   over the HTML plate, which hides once the plane has its pixels.

   Everything follows one screen-space quantity per vertex and per pixel:
   how far into the outer band of the viewport it is (`t`, 0 across the
   middle, 1 at the top or bottom edge; the band is the outer 20%).
   - The sheet bends: points sink away from the viewer by t, the corners
     most, so the outer corners curl away like a page being turned and the
     plate shrinks a little. The middle of the screen stays flat.
   - The cover blurs slightly (mip-biased taps).
   - In the outermost 15% it dissolves into a stipple: a dot screen in the
     ink colour, each dot as big as the pixel is far from the paper, all
     shrinking to nothing at the edge. It is a function
     of position only, so scrolling back reverses it exactly.

   Loaded with a dynamic import, so OGL never lands in the main bundle. */
import { Mesh, Plane, Program, Renderer, Texture, Transform } from 'ogl'

const vertex = /* glsl */ `
attribute vec3 position;
attribute vec2 uv;

uniform vec2 uViewport;  // canvas size, CSS px
uniform vec4 uRect;      // plate: left, top (CSS px, y down), width, height
uniform float uBand;     // the bending band, as a fraction of the height
uniform float uDepth;    // how far the edge of the band sinks, CSS px
uniform float uFocal;    // perspective focal length, CSS px

varying vec2 vLocal;     // CSS px from the plate centre, y up, before bending
varying float vT;

float band(float y) {
  float b = uBand * uViewport.y;
  return max(1.0 - smoothstep(0.0, b, y), smoothstep(uViewport.y - b, uViewport.y, y));
}

void main() {
  vec2 local = position.xy * uRect.zw;
  vec2 centre = uRect.xy + uRect.zw * 0.5;
  vec2 screen = centre + vec2(local.x, -local.y);
  float t = band(screen.y);
  // Corners sink most: the sheet turns from its outer corners.
  float c = abs(position.x) * 2.0;
  float z = uDepth * t * (0.35 + 0.65 * c * c);
  float s = uFocal / (uFocal + z);
  vec2 moved = centre + vec2(local.x, -local.y) * s;
  gl_Position = vec4(moved.x / uViewport.x * 2.0 - 1.0, 1.0 - moved.y / uViewport.y * 2.0, 0.0, 1.0);
  vLocal = local;
  vT = t;
}
`

const fragment = /* glsl */ `
precision highp float;

uniform sampler2D tMap;
uniform vec2 uImage;     // texture size, px
uniform vec2 uSize;      // plate size, CSS px
uniform vec2 uViewport;
uniform float uDpr;
uniform float uMat;      // paper mat width, CSS px
uniform float uRadius;
uniform vec3 uPaper;     // the mat (--surface)
uniform vec3 uRaised;    // the cover's place while it loads (--raised)
uniform vec3 uInk;       // frame lines and stipple (--ink-line)
uniform float uLines;    // 1 draws the frame lines (sketch), 0 none (--card-lines)
uniform vec2 uFocus;     // object-position, 0..1 from the top left
uniform float uZoom;
uniform float uLoaded;
uniform float uNda;      // NDA covers are only ever blurred past recognition
uniform float uDissolve; // the stipple band, as a fraction of the height
uniform float uCell;     // stipple pitch, CSS px

varying vec2 vLocal;
varying float vT;

float roundedBox(vec2 p, vec2 halfSize, float r) {
  vec2 q = abs(p) - halfSize + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 p = vLocal + uSize * 0.5;           // 0..uSize, y up
  vec2 inner = uSize - 2.0 * uMat;
  vec2 cp = (p - uMat) / inner;            // 0..1 inside the cover

  // object-fit: cover, with the card's focus and zoom.
  float cardAspect = inner.x / inner.y;
  float imageAspect = uImage.x / max(uImage.y, 1.0);
  vec2 scale = cardAspect > imageAspect ? vec2(1.0, imageAspect / cardAspect) : vec2(cardAspect / imageAspect, 1.0);
  scale /= uZoom;
  vec2 focus = vec2(uFocus.x, 1.0 - uFocus.y);
  vec2 uv = cp * scale + (1.0 - scale) * focus;

  // A slight blur in the band (and the NDA blur): a ring of mip-biased taps.
  float blurPx = vT * 3.0 + uNda * 24.0;
  vec2 r = blurPx * scale / inner;
  float bias = log2(1.0 + blurPx);
  vec3 cover = texture2D(tMap, uv, bias).rgb * 0.2;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7853982;
    cover += texture2D(tMap, uv + vec2(cos(a), sin(a)) * r, bias).rgb * 0.1;
  }
  cover = mix(uRaised, cover, uLoaded);

  bool inCover = cp.x > 0.0 && cp.x < 1.0 && cp.y > 0.0 && cp.y < 1.0;
  vec3 rgb = inCover ? cover : uPaper;

  // The ink frame at the plate's edge, and a fainter keyline round the cover.
  float edge = -roundedBox(vLocal, uSize * 0.5, uRadius);
  rgb = mix(rgb, uInk, (1.0 - smoothstep(0.0, 1.2, edge)) * 0.6 * uLines);
  vec2 dIn = abs(p - uSize * 0.5) - inner * 0.5;
  float keyline = abs(max(dIn.x, dIn.y));
  rgb = mix(rgb, uInk, (1.0 - smoothstep(0.0, 1.0, keyline)) * 0.35 * uLines);
  float alpha = smoothstep(-0.5, 0.5, edge);

  // The stipple dissolve, in the outermost band only.
  float y = uViewport.y - gl_FragCoord.y / uDpr;
  float b = uDissolve * uViewport.y;
  float d = max(1.0 - smoothstep(0.0, b, y), smoothstep(uViewport.y - b, uViewport.y, y));
  if (d > 0.0) {
    vec2 cell = gl_FragCoord.xy / uDpr / uCell;
    cell.x += mod(floor(cell.y), 2.0) * 0.5;   // offset rows: a stipple, not a grid
    float dist = length(fract(cell) - 0.5);
    // Dot size follows how far the pixel is from the paper, in either
    // theme: the mat dissolves to almost nothing, the picture to its marks.
    float ink = clamp(length(rgb - uPaper) / 0.85, 0.0, 1.0);
    float radius = (0.07 + 0.43 * sqrt(ink)) * (1.0 - smoothstep(0.4, 1.0, d));
    float dotA = 1.0 - smoothstep(radius - 0.08, radius + 0.08, dist);
    float s = smoothstep(0.0, 0.45, d);
    rgb = mix(rgb, uInk, s);
    alpha *= mix(1.0, dotA, s);
  }

  gl_FragColor = vec4(rgb, alpha);
}
`

export type PlaneItem = {
  plate: HTMLElement
  /** The cover <img>; its pixels are the texture (no second download). */
  image: HTMLImageElement
  /** A video drawn over the cover while it plays. */
  video?: HTMLVideoElement
  focus: { x: number; y: number }
  zoom: number
  nda: boolean
}

/** The bending band, outer 20% of the height; the stipple, outer 15%. */
export const BAND = 0.2
const DISSOLVE = 0.15
/** The paper mat's width, CSS px (.paper-mat matches). */
const MAT = 16

function tokenRgb(name: string): [number, number, number] {
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) return [1, 1, 1]
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#000'
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return [r / 255, g / 255, b / 255]
}

function loaded(img: HTMLImageElement) {
  return new Promise<void>((resolve, reject) => {
    if (img.complete && img.naturalWidth > 0) return resolve()
    img.addEventListener('load', () => resolve(), { once: true })
    img.addEventListener('error', () => reject(new Error('cover failed')), { once: true })
  })
}

type Entry = { item: PlaneItem; mesh: Mesh; texture: Texture; showingVideo: boolean }

export class WorkPlanes {
  readonly canvas: HTMLCanvasElement
  private renderer: Renderer
  private scene = new Transform()
  private entries: Entry[] = []
  private disposed = false
  private themeWatch: MutationObserver
  private dpr = Math.min(window.devicePixelRatio || 1, 2)

  private requestFrame: () => void

  constructor(items: PlaneItem[], requestFrame: () => void) {
    this.requestFrame = requestFrame
    this.renderer = new Renderer({ dpr: this.dpr, alpha: true, antialias: true, powerPreference: 'high-performance' })
    const gl = this.renderer.gl
    gl.clearColor(0, 0, 0, 0)
    this.canvas = gl.canvas as HTMLCanvasElement
    // Enough rows and columns for the bend to read as a curve.
    const geometry = new Plane(gl, { width: 1, height: 1, widthSegments: 24, heightSegments: 24 })

    for (const item of items) {
      const texture = new Texture(gl, { flipY: false, generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR, magFilter: gl.LINEAR })
      const program = new Program(gl, {
        vertex,
        fragment,
        transparent: true,
        depthTest: false,
        uniforms: {
          tMap: { value: texture },
          uImage: { value: [1, 1] },
          uSize: { value: [1, 1] },
          uRect: { value: [0, 0, 1, 1] },
          uViewport: { value: [1, 1] },
          uDpr: { value: this.dpr },
          uBand: { value: BAND },
          uDepth: { value: 260 },
          uFocal: { value: 900 },
          uMat: { value: MAT },
          uLines: { value: 1 },
          uRadius: { value: 4 },
          uPaper: { value: [1, 1, 1] },
          uRaised: { value: [1, 1, 1] },
          uInk: { value: [0, 0, 0] },
          uFocus: { value: [item.focus.x, item.focus.y] },
          uZoom: { value: item.zoom },
          uLoaded: { value: 0 },
          uNda: { value: item.nda ? 1 : 0 },
          uDissolve: { value: DISSOLVE },
          uCell: { value: 5 },
        },
      })
      const mesh = new Mesh(gl, { geometry, program })
      mesh.setParent(this.scene)
      const entry: Entry = { item, mesh, texture, showingVideo: false }
      this.entries.push(entry)
      void this.loadCover(entry)
    }

    const recolour = () => {
      const paper = tokenRgb('--surface')
      const raised = tokenRgb('--raised')
      const ink = tokenRgb('--ink-line')
      // Mat, corners and frame lines per mode (--card-*, as .paper-mat).
      const style = getComputedStyle(document.documentElement)
      const number = (name: string, fallback: number) => {
        const value = parseFloat(style.getPropertyValue(name))
        return Number.isFinite(value) ? value : fallback
      }
      for (const { mesh } of this.entries) {
        const u = mesh.program.uniforms
        u.uPaper.value = paper
        u.uRaised.value = raised
        u.uInk.value = ink
        u.uMat.value = number('--card-mat', MAT)
        u.uRadius.value = number('--card-radius', 4)
        u.uLines.value = number('--card-lines', 1)
      }
      this.requestFrame()
    }
    this.themeWatch = new MutationObserver(recolour)
    this.themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-style', 'data-mode'] })
    recolour()
  }

  private async loadCover(entry: Entry) {
    try {
      await loaded(entry.item.image)
      const bitmap = await createImageBitmap(entry.item.image, { imageOrientation: 'flipY' })
      if (this.disposed) return
      entry.texture.image = bitmap as unknown as HTMLImageElement
      entry.mesh.program.uniforms.uImage.value = [bitmap.width, bitmap.height]
      entry.mesh.program.uniforms.uLoaded.value = 1
      entry.item.plate.dataset.glReady = ''
      this.requestFrame()
    } catch {
      /* The HTML plate stays visible and the plane draws an empty mat. */
    }
  }

  /** Draw one frame. Returns whether a playing video needs the next one. */
  render(width: number, height: number): boolean {
    if (this.disposed) return false
    if (this.canvas.width !== Math.round(width * this.dpr) || this.canvas.height !== Math.round(height * this.dpr)) {
      this.renderer.setSize(width, height)
    }
    let videoLive = false
    for (const entry of this.entries) {
      const { mesh, item } = entry
      const box = item.plate.getBoundingClientRect()
      // Off screen: nothing to draw.
      mesh.visible = box.bottom > 0 && box.top < height
      if (!mesh.visible) continue
      const u = mesh.program.uniforms
      u.uRect.value = [box.left, box.top, box.width, box.height]
      u.uSize.value = [box.width, box.height]
      u.uViewport.value = [width, height]

      // A playing video replaces the cover, frame by frame.
      const video = item.video
      const live = !!video && !video.paused && video.readyState >= 2
      if (live && video) {
        videoLive = true
        // Videos upload unflipped: WebGL's flip flag applies to them.
        entry.texture.flipY = true
        entry.texture.image = video
        entry.texture.needsUpdate = true
        u.uImage.value = [video.videoWidth, video.videoHeight]
        entry.showingVideo = true
      }
    }
    this.renderer.render({ scene: this.scene })
    return videoLive
  }

  dispose() {
    this.disposed = true
    this.themeWatch.disconnect()
    for (const { item } of this.entries) delete item.plate.dataset.glReady
    this.renderer.gl.getExtension('WEBGL_lose_context')?.loseContext()
    this.canvas.remove()
  }
}
