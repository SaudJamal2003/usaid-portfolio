/* The solid egg used wherever the interface talks about eggs: the tracker
   button and the badges in its list. Filled, unlike the rest of the
   interface's outline icons, so the eggs read as their own small world. */

const EGG = 'M10 1C5.2 1 1.5 8.8 1.5 14.6 1.5 19.6 5.3 23 10 23s8.5-3.4 8.5-8.4C18.5 8.8 14.8 1 10 1z'

export function EggShape({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 24" aria-hidden="true" className={className}>
      <path d={EGG} fill="currentColor" />
    </svg>
  )
}

/* A numbered egg badge: accent when found, a quiet raised egg when not.
   The number is inside the egg, so the list keeps its order. */
export function EggBadge({ n, found }: { n: number; found: boolean }) {
  return (
    <span aria-hidden="true" className="relative inline-grid h-6 w-5 shrink-0 place-items-center">
      <EggShape className={`absolute inset-0 size-full ${found ? 'text-accent' : 'text-raised'}`} />
      <span className={`relative pt-1 text-[11px] font-semibold leading-none tabular-nums ${found ? 'text-on-accent' : 'text-ink-2'}`}>
        {n}
      </span>
    </span>
  )
}
