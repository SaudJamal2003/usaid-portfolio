/* A person's avatar, pixel style. With a photo (public/avatars/<id>.webp,
   made by scripts/pixel-avatar.mjs, which dithers every photo the same
   way) it shows that, cells kept square. Without one it draws a 16 x 16
   pixel figure, the same for the same id every time: a head, eyes, one of
   four hairstyles and one of two shirt colours, picked from the id. A
   placeholder, not a likeness of anyone. Its colours are CSS variables
   (index.css .pixel-avatar; sketch.css redraws it in ink). Decorative:
   whoever it is, is named next to it. */

type AvatarProps = { id: string; photo?: string; size: number; className?: string }

type Part = 'face' | 'hair' | 'shirt'

function hash(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)

/** [col, row] cells per part, for an id. */
function figure(id: string): Record<Part, [number, number][]> {
  const h = hash(id)
  const cells: Record<Part, Map<string, [number, number]>> = { face: new Map(), hair: new Map(), shirt: new Map() }
  const put = (part: Part, cols: number[], rows: number[]) => {
    for (const r of rows)
      for (const c of cols) {
        for (const p of Object.values(cells)) p.delete(`${c},${r}`)
        cells[part].set(`${c},${r}`, [c, r])
      }
  }
  // Shoulders, neck, head.
  put('shirt', range(3, 12), [12])
  put('shirt', range(2, 13), range(13, 15))
  put('face', [7, 8], [11])
  put('face', range(6, 9), [4, 10])
  put('face', range(5, 10), range(5, 9))
  // Hair: one of four.
  const style = h % 4
  if (style === 0) {
    put('hair', range(5, 10), [3, 4])
    put('hair', [5, 10], [5])
  } else if (style === 1) {
    // A tall quiff, swept to one side.
    put('hair', range(7, 10), [1])
    put('hair', range(5, 11), [2, 3, 4])
    put('hair', [5], [5, 6])
    put('hair', [9, 10], [5])
  } else if (style === 2) {
    put('hair', range(5, 10), [3, 4])
    put('hair', [4, 5, 10, 11], range(5, 11))
  } else {
    put('hair', [7, 8], [1, 2])
    put('hair', range(5, 10), [3, 4])
  }
  // Eyes.
  put('hair', [6, 9], [7])
  return { face: [...cells.face.values()], hair: [...cells.hair.values()], shirt: [...cells.shirt.values()] }
}

const pathOf = (cells: [number, number][]) => cells.map(([c, r]) => `M${c} ${r}h1v1h-1z`).join('')

export function Avatar({ id, photo, size, className = '' }: AvatarProps) {
  const box = `pixel-avatar block shrink-0 overflow-hidden rounded-full ${className}`
  if (photo)
    return (
      <img
        src={photo}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        className={box}
        style={{ width: size, height: size, imageRendering: 'pixelated' }}
      />
    )
  const f = figure(id)
  const shirt = hash(id) & 4 ? 'var(--av-shirt)' : 'var(--av-shirt-alt)'
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" className={box} style={{ background: 'var(--av-bg)' }}>
      <path d={pathOf(f.shirt)} style={{ fill: shirt }} />
      <path d={pathOf(f.face)} style={{ fill: 'var(--av-face)' }} />
      <path d={pathOf(f.hair)} style={{ fill: 'var(--av-hair)' }} />
    </svg>
  )
}
