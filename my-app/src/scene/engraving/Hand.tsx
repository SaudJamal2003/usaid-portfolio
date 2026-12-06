import { INK } from './inkStyle'

/** A handwritten note in the scene, in the ink. */
export function Hand({ x, y, size = 34, rotate = -6, className = '', anchor = 'middle', children }: { x: number; y: number; size?: number; rotate?: number; className?: string; anchor?: 'start' | 'middle' | 'end'; children: string }) {
  return (
    <text x={x} y={y} transform={`rotate(${rotate} ${x} ${y})`} textAnchor={anchor} className={`ie-hand ${className}`} style={{ ...INK, fontSize: size }}>
      {children}
    </text>
  )
}
