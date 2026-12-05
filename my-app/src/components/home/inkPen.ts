/* The sketch's pen: hand-drawn lines with a fixed wobble, shared by the
   ink drawings (InkCounters, InkCaseFrame). In the sketch chunk only. */

/** A fixed wobble, so the drawing is the same every visit. */
export function jitter(seed: number, amount: number) {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((((h ^ (h >>> 16)) >>> 0) / 4294967296) * 2 - 1) * amount
}

/** A hand-drawn box: each corner a little off, each side a little bowed. */
export function wobblyBox(x: number, y: number, w: number, h: number, seed: number) {
  const c = [
    [x + jitter(seed, 0.7), y + jitter(seed + 1, 0.7)],
    [x + w + jitter(seed + 2, 0.7), y + jitter(seed + 3, 0.7)],
    [x + w + jitter(seed + 4, 0.7), y + h + jitter(seed + 5, 0.7)],
    [x + jitter(seed + 6, 0.7), y + h + jitter(seed + 7, 0.7)],
  ]
  const side = (a: number[], b: number[], k: number) => {
    const mx = (a[0] + b[0]) / 2 + jitter(seed + 10 + k, 0.6)
    const my = (a[1] + b[1]) / 2 + jitter(seed + 20 + k, 0.6)
    return `Q${mx.toFixed(2)} ${my.toFixed(2)} ${b[0].toFixed(2)} ${b[1].toFixed(2)}`
  }
  // The pen overshoots where it started, as a hand does.
  return `M${c[0][0].toFixed(2)} ${c[0][1].toFixed(2)}${side(c[0], c[1], 0)}${side(c[1], c[2], 1)}${side(c[2], c[3], 2)}${side(c[3], c[0], 3)}l${(1.2 + jitter(seed + 30, 0.5)).toFixed(2)} ${jitter(seed + 31, 0.6).toFixed(2)}`
}
