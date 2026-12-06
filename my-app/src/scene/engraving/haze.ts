import { SCENE_H, SCENE_W } from './config'

/** How wide a wipe through the haze is, in scene px. */
export const WIPE_WIDTH = 110

/** The haze veil's mask: opaque, with the wiped strokes cut out (soft). */
export function hazeMask(d: string) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${SCENE_W} ${SCENE_H}' preserveAspectRatio='none'><defs><filter id='s' filterUnits='userSpaceOnUse' x='0' y='0' width='${SCENE_W}' height='${SCENE_H}'><feGaussianBlur stdDeviation='14'/></filter><mask id='m' maskUnits='userSpaceOnUse' x='0' y='0' width='${SCENE_W}' height='${SCENE_H}'><rect width='${SCENE_W}' height='${SCENE_H}' fill='white'/><path d='${d}' fill='none' stroke='black' stroke-width='${WIPE_WIDTH}' stroke-linecap='round' stroke-linejoin='round' filter='url(#s)'/></mask></defs><rect width='${SCENE_W}' height='${SCENE_H}' fill='black' mask='url(#m)'/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

