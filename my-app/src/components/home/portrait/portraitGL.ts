/* The particle portrait's renderer. Loaded with a dynamic import on first
   use, so OGL and this file never land in the main bundle.

   One canvas, twice the portrait's size (the swirl needs room), drawing:
   - the photo, as one textured quad with a parallax depth shift (the
     pseudo-depth in portrait-data.png's green channel), so the idle tilt
     has depth while the photo shows;
   - the particles: N points sampled from the cutout (where its ink weight
     is high: shadow and edges), each with its home, depth, weight and a
     random seed. Every bit of motion happens in the vertex shader, driven
     by a handful of uniforms: dissolve (0 rest, 1 swirling), burst, the
     cursor, the tilt and time. The CPU only eases those numbers. */
import { Geometry, Mesh, Plane, Program, Renderer, Texture } from 'ogl'

export type PortraitUniforms = {
  /** 0 at rest (the photo), 1 fully dissolved into particles. */
  dissolve: number
  /** 0 to 1 and back: the click's burst. */
  burst: number
  /** Cursor in portrait space: -1 to 1 across the portrait, y up. */
  mouse: [number, number]
  /** Depth shift, -1 to 1 on each axis (about 15 degrees at 1). */
  tilt: [number, number]
  time: number
}

export type PortraitColours = { ink: [number, number, number]; pale: [number, number, number] }

const particleVertex = /* glsl */ `
attribute vec2 aHome;
attribute vec4 aInfo; // depth, weight, seed, pale

uniform vec2 uMouse;
uniform vec2 uTilt;
uniform float uDissolve;
uniform float uBurst;
uniform float uTime;
uniform float uPx;
uniform float uScale;

varying float vAlpha;
varying float vPale;

void main() {
  float depth = aInfo.x;
  // Ink weight on paper.
  float weight = aInfo.y;
  float seed = aInfo.z;

  vec2 p = aHome + uTilt * (depth - 0.5) * 0.16;

  // Each particle leaves (and comes home) on its own beat.
  float d = clamp(uDissolve * 1.5 - seed * 0.5, 0.0, 1.0);
  d = d * d * (3.0 - 2.0 * d);

  // Swirl around the cursor: strong close to it, fading out quickly, so the
  // face still reads away from the pointer. Everything drifts a little.
  vec2 toM = p - uMouse;
  float fall = exp(-dot(toM, toM) * 4.5);
  float angle = d * fall * 2.4 * (0.5 + seed) + d * 0.05 * sin(uTime * 0.8 + seed * 6.2832);
  float c = cos(angle);
  float s = sin(angle);
  vec2 q = uMouse + vec2(c * toM.x - s * toM.y, s * toM.x + c * toM.y) * (1.0 + d * fall * 0.55 * (0.4 + seed));
  q += d * (0.012 + 0.05 * fall) * vec2(sin(uTime * 1.1 + seed * 40.0), cos(uTime * 0.9 + seed * 31.0));

  // The burst: outward from the face, each particle its own distance.
  vec2 dir = normalize(aHome * vec2(1.0, 0.9) + vec2(seed - 0.5, fract(seed * 7.31) - 0.5) * 0.6 + 0.0001);
  q += dir * uBurst * (0.25 + 0.9 * fract(seed * 13.7));

  gl_Position = vec4(q * uScale, 0.0, 1.0);
  gl_PointSize = uPx * (0.6 + weight * 0.7);
  vAlpha = smoothstep(0.15, 0.75, weight);
  vPale = aInfo.w;
}
`

const particleFragment = /* glsl */ `
precision mediump float;
uniform vec3 uInk;
uniform vec3 uPale;
uniform float uShow;
varying float vAlpha;
varying float vPale;

void main() {
  float r = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.3, r) * vAlpha * uShow;
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(uInk, uPale, vPale) * a, a);
}
`

const photoVertex = /* glsl */ `
attribute vec3 position;
attribute vec2 uv;
uniform float uScale;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy * 2.0 * uScale, 0.0, 1.0);
}
`

const photoFragment = /* glsl */ `
precision mediump float;
uniform sampler2D tPhoto;
uniform sampler2D tData;
uniform vec2 uTilt;
uniform float uPhoto;
varying vec2 vUv;
void main() {
  float depth = texture2D(tData, vUv).g;
  vec2 uv = vUv - uTilt * (depth - 0.5) * 0.08;
  // Premultiplied throughout (texture, output and canvas), so the cutout's
  // soft edge and the fade land on the page exactly as the plain <img> does.
  vec4 col = texture2D(tPhoto, uv);
  // The shoulders' fade: the same linear ramp as the plain photo's CSS mask
  // (opaque to 78% of the height, then down to nothing at the bottom).
  float fade = clamp(vUv.y / 0.22, 0.0, 1.0);
  gl_FragColor = col * fade * uPhoto;
}
`

/** Seeded, so the same particles every visit. */
function random(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
}

/** Sample particles from the data image, weighted by ink weight: the
    shadows, drawn in ink on the paper. `count` was set when the dots also
    gathered in the lights (for the night page, now gone); only the
    shadows' share of it is drawn, so the portrait keeps its density. */
function sample(data: ImageData, budget: number) {
  const { width: w, height: h, data: px } = data
  const cumulative = new Float32Array(w * h)
  let total = 0
  let lights = 0
  for (let i = 0; i < w * h; i++) {
    const alpha = px[i * 4 + 3] / 255
    const w = px[i * 4 + 2] / 255
    if (alpha > 0.4) {
      total += alpha * (0.03 + w ** 2.4)
      lights += alpha * 0.7 * (1 - w) ** 2.4
    }
    cumulative[i] = total
  }
  const count = Math.round((budget * total) / (total + lights || 1))
  const rand = random(7)
  const home = new Float32Array(count * 2)
  const info = new Float32Array(count * 4)
  for (let n = 0; n < count; n++) {
    // Binary search the cumulative weights.
    const target = rand() * total
    let lo = 0
    let hi = w * h - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (cumulative[mid] < target) lo = mid + 1
      else hi = mid
    }
    const x = lo % w
    const y = (lo / w) | 0
    home[n * 2] = ((x + rand()) / w) * 2 - 1
    home[n * 2 + 1] = 1 - ((y + rand()) / h) * 2
    info[n * 4] = px[lo * 4 + 1] / 255
    info[n * 4 + 1] = px[lo * 4 + 2] / 255
    info[n * 4 + 2] = rand()
    info[n * 4 + 3] = rand() < 0.16 ? 1 : 0
  }
  return { home, info }
}

export function createPortraitGL(
  canvas: HTMLCanvasElement,
  { photo, data, count }: { photo: HTMLImageElement; data: HTMLImageElement; count: number },
) {
  // Premultiplied alpha: OGL then blends with ONE, ONE_MINUS_SRC_ALPHA, which
  // keeps the canvas's own alpha right (plain alpha blending squares it).
  // Without WebGL, leave quietly (OGL would log an error before failing).
  const probe = document.createElement('canvas')
  const context = probe.getContext('webgl2') ?? probe.getContext('webgl')
  if (!context) throw new Error('no webgl')
  context.getExtension('WEBGL_lose_context')?.loseContext()
  const renderer = new Renderer({ canvas, alpha: true, premultipliedAlpha: true, antialias: false, dpr: Math.min(window.devicePixelRatio || 1, 2) })
  const gl = renderer.gl
  gl.clearColor(0, 0, 0, 0)

  const scratch = document.createElement('canvas')
  scratch.width = data.naturalWidth
  scratch.height = data.naturalHeight
  const ctx = scratch.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('2D canvas unavailable')
  ctx.drawImage(data, 0, 0)
  const { home, info } = sample(ctx.getImageData(0, 0, scratch.width, scratch.height), count)

  const tilt = { value: [0, 0] }
  const scale = { value: 0.5 }

  const photoMesh = new Mesh(gl, {
    geometry: new Plane(gl),
    program: new Program(gl, {
      vertex: photoVertex,
      fragment: photoFragment,
      transparent: true,
      uniforms: {
        tPhoto: { value: new Texture(gl, { image: photo, generateMipmaps: false, premultiplyAlpha: true }) },
        tData: { value: new Texture(gl, { image: data, generateMipmaps: false }) },
        uTilt: tilt,
        uPhoto: { value: 1 },
        uScale: scale,
      },
    }),
  })

  const points = new Mesh(gl, {
    mode: gl.POINTS,
    geometry: new Geometry(gl, {
      aHome: { size: 2, data: home },
      aInfo: { size: 4, data: info },
    }),
    program: new Program(gl, {
      vertex: particleVertex,
      fragment: particleFragment,
      transparent: true,
      depthTest: false,
      uniforms: {
        uMouse: { value: [0, 0] },
        uTilt: tilt,
        uDissolve: { value: 0 },
        uBurst: { value: 0 },
        uTime: { value: 0 },
        uPx: { value: 2 },
        uScale: scale,
        uInk: { value: [0.18, 0.29, 0.58] },
        uPale: { value: [0.5, 0.6, 0.8] },
        uShow: { value: 0 },
      },
    }),
  })

  let cssSize = 0

  return {
    /** `size`: the canvas's CSS size, twice the portrait. */
    resize(size: number) {
      if (!size || size === cssSize) return
      cssSize = size
      renderer.setSize(size, size)
      // About 1.5px dots at the 192px portrait (the canvas is twice that).
      points.program.uniforms.uPx.value = (1.5 * renderer.dpr * size) / 384
    },
    setColours({ ink, pale }: PortraitColours) {
      points.program.uniforms.uInk.value = ink
      points.program.uniforms.uPale.value = pale
    },
    render(u: PortraitUniforms) {
      if (!cssSize) return
      const active = Math.max(u.dissolve, u.burst)
      tilt.value = u.tilt
      photoMesh.program.uniforms.uPhoto.value = 1 - smoothstep(0, 0.3, active)
      const p = points.program.uniforms
      p.uMouse.value = u.mouse
      p.uDissolve.value = u.dissolve
      p.uBurst.value = u.burst
      p.uTime.value = u.time
      p.uShow.value = smoothstep(0, 0.08, active)
      gl.clear(gl.COLOR_BUFFER_BIT)
      renderer.autoClear = false
      if (photoMesh.program.uniforms.uPhoto.value > 0.001) renderer.render({ scene: photoMesh })
      if (p.uShow.value > 0.001) renderer.render({ scene: points })
    },
    destroy() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export type PortraitGL = ReturnType<typeof createPortraitGL>
