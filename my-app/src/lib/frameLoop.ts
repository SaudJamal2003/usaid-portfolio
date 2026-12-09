/* The site's one animation loop.

   Everything that animates per frame (the carousel and Lenis's smooth
   scroll, the weather particles, the heat shimmer, and the eggs to come)
   registers a task here instead of running its own requestAnimationFrame.
   There is then at most one rAF callback per frame, and when no task needs
   a frame there is none at all: the loop sleeps until something wakes it.

   A task returns true to be called again next frame, false to go dormant.
   Anything that should restart a dormant task (input, a resize, the section
   coming back on screen) calls wake(). */

export type FrameTask = {
  /** Ask for frames again. Returns true if the task was dormant. */
  wake(): boolean
  /** Unregister for good. */
  remove(): void
}

type Entry = { run: (now: number, dt: number) => boolean; first: boolean }

const active = new Set<Entry>()
let raf = 0
let last = 0

function frame(now: number) {
  raf = 0
  const dt = Math.min(64, Math.max(0, now - last))
  last = now
  // The smooth scroll moves the page first; the rest then read it where it is.
  for (const entry of [...active].sort((a, b) => Number(b.first) - Number(a.first))) {
    let keep = false
    try {
      keep = entry.run(now, dt)
    } catch (error) {
      // One broken task must not stop every other animation on the page.
      console.error(error)
    }
    if (!keep) active.delete(entry)
  }
  if (active.size > 0) raf = requestAnimationFrame(frame)
}

export function addFrameTask(run: (now: number, dt: number) => boolean, { first = false } = {}): FrameTask {
  const entry: Entry = { run, first }
  return {
    wake() {
      if (active.has(entry)) return false
      active.add(entry)
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
      return true
    },
    remove() {
      active.delete(entry)
      if (active.size === 0 && raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    },
  }
}
