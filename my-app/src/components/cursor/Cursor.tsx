import { useEffect } from 'react'
import { addFrameTask } from '../../lib/frameLoop'

/* The pointer, in the site's pixel and paper language. One component, made
   once at the app root (CursorSlot.tsx) after the page has loaded, and only
   where there is a mouse: (hover: hover) and (pointer: fine). Touch gets
   nothing: no elements, no listeners.

   It draws nothing the page reads: aria-hidden, pointer-events none, never
   focused, and the focus rings are the page's own. The native cursor goes
   (html.has-cursor) only once this has drawn its first frame, comes back over
   inputs, textareas, selects, contenteditable, iframes and anything marked
   data-cursor="off", and comes back everywhere if anything here throws.

   What it shows follows what is under the pointer (data attributes and
   element names, read when the element changes, never the layout):
     the page        a pixel arrow in ink with a paper edge, and a 6px accent
                     dot that trails it
     links, buttons  the dot grows into a soft 40px circle
     data-cursor="View" (any label), or "circle"
                     a pill with the label, or the plain circle; a card with a
                     hover video gets a small pill beside the pointer, so it
                     never covers the picture
     text            a 2 x 20 bar
     sketch mode     a blue-ink pen nib, and a trail of up to 12 dots that fade
                     in 400 ms
   Press squishes it and throws four small squares; resting 3 s bobs it 2px.
   Reduced motion keeps all of the above still: no trail, bob, squish,
   particles or lag.

   Per frame it writes two transforms, in the site's one loop
   (lib/frameLoop.ts), which it leaves sleeping while the pointer is still,
   outside the window or the tab is hidden. */

const FINE = '(hover: hover) and (pointer: fine)'
const NATIVE = 'input,textarea,select,[contenteditable]:not([contenteditable="false"]),iframe,[data-cursor="off"]'
const LINK = 'a[href],button,[role="button"],summary,label'
const TEXT = 'p,h1,h2,h3,h4,h5,h6,li,blockquote'
const LAG = 0.18
const IDLE = 3000
const TRAIL = 12

/* The arrow and the nib, as rows of pixels with the tip at the top left. */
const ARROW = ['X', 'XX', 'XXX', 'XXXX', 'XXXXX', 'XXXXXX', 'XXXXXXX', 'XXXXXXXX', 'XXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXXX', 'XXXXXX', 'XXX.XXX', 'XX..XXX', 'X....XXX', '.....XXX']
const NIB = ['X', 'XX', 'XXX', '.XXX', '..XXX', '...XXX', '....XXX', '.....XXX', '......XXXX', '.......XXXX', '........XXXX', '.........XXX']

/** One SVG path of the rows' pixels, grown by `grow` pixels all round. */
function pixels(rows: string[], grow: number, at: number) {
  const on = (x: number, y: number) => rows[y]?.[x] === 'X'
  const near = (x: number, y: number) => {
    for (let dy = -grow; dy <= grow; dy++) for (let dx = -grow; dx <= grow; dx++) if (on(x + dx, y + dy)) return true
    return false
  }
  const width = Math.max(...rows.map((r) => r.length))
  let d = ''
  for (let y = -grow; y < rows.length + grow; y++) {
    for (let x = -grow; x < width + grow; x++) {
      if (!near(x, y)) continue
      let run = 1
      while (near(x + run, y)) run++
      d += `M${x + at} ${y + at}h${run}v1h-${run}z`
      x += run
    }
  }
  return d
}

const svg = (rows: string[], colour: string) => {
  const w = Math.max(...rows.map((r) => r.length)) + 2
  return `<svg viewBox="0 0 ${w} ${rows.length + 2}" width="${w}" height="${rows.length + 2}" shape-rendering="crispEdges"><path d="${pixels(rows, 1, 1)}" fill="var(--bg)"/><path d="${pixels(rows, 0, 1)}" fill="${colour}"/></svg>`
}

const CSS = `
html.has-cursor,html.has-cursor *{cursor:none}
html.has-cursor :is(${NATIVE},[data-cursor="off"] *){cursor:auto}
.xc,.xc *{pointer-events:none;box-sizing:border-box}
.xc{position:fixed;left:0;top:0;z-index:2147483000;opacity:0;transition:opacity 150ms}
.xc[data-on]{opacity:1}
.xc[data-s="native"]{opacity:0}
.xc>*{position:absolute;left:0;top:0;will-change:transform}
.xa,.xb{position:absolute;left:0;top:0;transition:transform 150ms,opacity 150ms}
.xa{margin:-1px 0 0 -1px}.xb{margin:-1px 0 0 -1px;display:none}
.xa svg,.xb svg{display:block}
.xk{position:absolute;left:0;top:0;transform-origin:0 0;transition:transform 100ms}
.xk[data-down]{transform:scale(.85)}
.xk[data-up]{transition:transform 220ms cubic-bezier(.3,2,.5,1)}
.xc[data-sk] .xa{display:none}.xc[data-sk] .xb{display:block}
.xc:is([data-s=link],[data-s=pill],[data-s=circle],[data-s=text]) .xa,.xc:is([data-s=link],[data-s=pill],[data-s=circle],[data-s=text]) .xb{opacity:0}
.xd{width:6px;height:6px;margin:5px 0 0 0;background:var(--accent);transition:opacity 150ms}
.xc:not([data-s=arrow]) .xd{opacity:0}
.xh{width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:color-mix(in oklab,var(--ink) 10%,transparent);opacity:0;transform:scale(.15);transition:transform 150ms,opacity 150ms}
.xc:is([data-s=link],[data-s=circle]) .xh{opacity:1;transform:none}
.xp{display:grid;place-items:center;min-width:72px;height:36px;padding:0 14px;margin:-18px 0 0 -36px;border-radius:18px;background:var(--ink);color:var(--bg);font:500 13px/1 var(--font-sans,system-ui,sans-serif);white-space:nowrap;opacity:0;transform:scale(.4);transition:transform 150ms,opacity 150ms}
.xc[data-s=pill] .xp{opacity:1;transform:none}
.xc[data-small] .xp{min-width:48px;height:24px;padding:0 9px;margin:6px 0 0 6px;border-radius:12px;font-size:12px;transform-origin:0 0}
.xt{width:2px;height:20px;margin:-10px 0 0 -1px;background:var(--ink);opacity:0;transition:opacity 150ms}
.xc[data-s=text] .xt{opacity:1}
.xk[data-idle]{animation:xbob 1.2s ease-in-out infinite alternate}
@keyframes xbob{to{transform:translate3d(0,2px,0)}}
.xq{position:fixed;left:0;top:0;z-index:2147483000;width:4px;height:4px;margin:-2px 0 0 -2px;background:var(--ink);opacity:0;pointer-events:none}
.xq.x-trail{width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:var(--ink-line)}
@media (prefers-reduced-motion:reduce){.xc *,.xc{transition:none!important}.xk{animation:none!important}.xk[data-down]{transform:none}}
`

type State = 'arrow' | 'link' | 'pill' | 'circle' | 'text' | 'native'

export default function Cursor() {
  useEffect(() => {
    const mq = window.matchMedia(FINE)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let stop = () => {}
    const sync = () => {
      stop()
      stop = mq.matches ? run(reduced) : () => {}
    }
    sync()
    mq.addEventListener('change', sync)
    return () => {
      mq.removeEventListener('change', sync)
      stop()
    }
  }, [])
  return null
}

function run(reduced: MediaQueryList): () => void {
  const html = document.documentElement
  const style = document.createElement('style')
  style.textContent = CSS
  const root = document.createElement('div')
  root.className = 'xc'
  root.setAttribute('aria-hidden', 'true')
  root.innerHTML = `<div class="xh"></div><div class="xd"></div><div class="xp"></div><div class="xs"><div class="xk"><div class="xa">${svg(ARROW, 'var(--ink)')}</div><div class="xb">${svg(NIB, 'var(--ink-line)')}</div><div class="xt"></div></div></div>`
  // Two places move: the pointer's (arrow, bar) and the follower's (the rest).
  const [halo, dot, pill, tip] = Array.from(root.children) as HTMLElement[]
  const pool = (n: number, cls: string) =>
    Array.from({ length: n }, () => {
      const el = document.createElement('div')
      el.className = `xq ${cls}`
      el.setAttribute('aria-hidden', 'true')
      return el
    })
  const knob = tip.firstElementChild as HTMLElement
  const sparks = pool(4, '')
  const trail = pool(TRAIL, 'x-trail')

  let x = 0
  let y = 0
  let fx = 0
  let fy = 0
  let state: State = 'arrow'
  let over: Element | null = null
  let held: Element | null = null
  let inside = false
  let seen = false
  let last = 0
  let idleTimer = 0
  let drop = 0
  let sx = 0
  let sy = 0
  let dead = false

  const place = (el: HTMLElement, px: number, py: number) => (el.style.transform = `translate3d(${px}px,${py}px,0)`)

  const task = addFrameTask(() => {
    if (!inside || document.hidden || dead) return false
    const lag = reduced.matches ? 1 : LAG
    fx += (x - fx) * lag
    fy += (y - fy) * lag
    const settled = Math.abs(x - fx) < 0.1 && Math.abs(y - fy) < 0.1
    if (settled) {
      fx = x
      fy = y
    }
    place(tip, x, y)
    for (const el of [halo, dot, pill]) place(el, fx, fy)
    if (root.dataset.sk !== undefined && !reduced.matches && Math.hypot(x - sx, y - sy) > 7) {
      sx = x
      sy = y
      const t = trail[drop++ % TRAIL]
      t.animate([{ opacity: 0.5, transform: `translate3d(${x}px,${y}px,0) scale(1)` }, { opacity: 0, transform: `translate3d(${x}px,${y}px,0) scale(.4)` }], { duration: 400, easing: 'ease-out' })
    }
    return !settled
  })

  const classify = (target: Element | null) => {
    over = target
    held = null
    state = 'arrow'
    if (!target) return
    if (target.closest(NATIVE)) state = 'native'
    else if ((held = target.closest('[data-cursor]'))) state = held.getAttribute('data-cursor') === 'circle' ? 'circle' : 'pill'
    else if (target.closest(LINK)) state = 'link'
    else if (target.closest(TEXT)) state = 'text'
  }

  const paint = () => {
    root.dataset.s = state
    if (state === 'pill') {
      pill.textContent = held?.getAttribute('data-cursor') ?? ''
      // A picture in motion keeps its screens clear: a small pill off the pointer.
      if (held?.closest('[data-video-on]')) root.dataset.small = ''
      else delete root.dataset.small
    }
    if (html.dataset.mode === 'sketch') root.dataset.sk = ''
    else delete root.dataset.sk
  }

  const idle = () => {
    clearTimeout(idleTimer)
    delete knob.dataset.idle
    idleTimer = window.setTimeout(() => {
      if (!reduced.matches && performance.now() - last >= IDLE - 50) knob.dataset.idle = ''
    }, IDLE)
  }

  const guard = <E extends Event>(fn: (e: E) => void) => (e: E) => {
    try {
      fn(e)
    } catch (error) {
      console.error(error)
      destroy()
    }
  }

  const onMove = guard<PointerEvent>((e) => {
    if (e.pointerType !== 'mouse') return
    x = e.clientX
    y = e.clientY
    last = performance.now()
    if (!inside) {
      inside = true
      fx = x
      fy = y
      root.dataset.on = ''
    }
    if (!seen) {
      seen = true
      root.dataset.on = ''
      place(tip, x, y)
      for (const el of [halo, dot, pill]) place(el, x, y)
      // The native cursor goes only now that this one is showing.
      html.classList.add('has-cursor')
    }
    const target = e.target as Element | null
    if (target !== over || held?.isConnected === false) {
      classify(target)
      // A modal <dialog> is in the top layer: show the cursor inside it.
      const dialog = target?.closest('dialog[open]') ?? null
      const home = dialog ?? document.body
      if (root.parentNode !== home) home.append(root)
    } else if (state === 'pill') pill.textContent = held?.getAttribute('data-cursor') ?? ''
    paint()
    idle()
    task.wake()
  })

  const onDown = guard<PointerEvent>((e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !seen || reduced.matches) return
    knob.dataset.down = ''
    delete knob.dataset.up
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i]
      const angle = (i / sparks.length) * Math.PI * 2 + Math.PI / 4
      s.animate(
        [
          { opacity: 1, transform: `translate3d(${x}px,${y}px,0)` },
          { opacity: 0, transform: `translate3d(${x + Math.cos(angle) * 18}px,${y + Math.sin(angle) * 18}px,0)` },
        ],
        { duration: 300, easing: 'ease-out' },
      )
    }
  })
  const onUp = guard<PointerEvent>(() => {
    if (knob.dataset.down === undefined) return
    delete knob.dataset.down
    knob.dataset.up = ''
  })

  const leave = () => {
    inside = false
    delete root.dataset.on
    task.remove()
  }
  const enter = () => {
    if (seen) {
      inside = true
      root.dataset.on = ''
      task.wake()
    }
  }
  const onHidden = () => (document.hidden ? leave() : undefined)

  function destroy() {
    if (dead) return
    dead = true
    clearTimeout(idleTimer)
    task.remove()
    html.classList.remove('has-cursor')
    document.removeEventListener('pointermove', onMove)
    document.removeEventListener('pointerdown', onDown)
    document.removeEventListener('pointerup', onUp)
    html.removeEventListener('mouseleave', leave)
    html.removeEventListener('mouseenter', enter)
    document.removeEventListener('visibilitychange', onHidden)
    window.removeEventListener('blur', leave)
    for (const el of [root, style, ...sparks, ...trail]) el.remove()
  }

  try {
    document.head.append(style)
    document.body.append(root, ...sparks, ...trail)
    document.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerdown', onDown, { passive: true })
    document.addEventListener('pointerup', onUp, { passive: true })
    html.addEventListener('mouseleave', leave)
    html.addEventListener('mouseenter', enter)
    document.addEventListener('visibilitychange', onHidden)
    window.addEventListener('blur', leave)
  } catch (error) {
    console.error(error)
    destroy()
  }
  return destroy
}
