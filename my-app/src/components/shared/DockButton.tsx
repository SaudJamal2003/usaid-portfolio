import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

/* One control in the dock: a 44px target with its icon (and a visible
   word where there is room), named by `label`, and a tooltip with the name
   and its keyboard shortcut on hover and on keyboard focus (none on touch
   screens, index.css .dock-tip). Pressed and expanded states are the
   caller's aria-pressed and aria-expanded. */

export const DOCK_ITEM =
  'dock-tool relative inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 text-[15px] font-medium text-ink-2 ' +
  'transition-colors duration-[var(--duration-hover)] hover:text-ink aria-pressed:bg-raised aria-pressed:text-ink aria-expanded:bg-raised aria-expanded:text-ink'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  /** A single key, shown in the tooltip and announced (aria-keyshortcuts). */
  shortcut?: string
  children: ReactNode
}

export const DockButton = forwardRef<HTMLButtonElement, Props>(function DockButton(
  { label, shortcut, children, className = '', ...rest },
  ref,
) {
  return (
    <button ref={ref} type="button" aria-label={label} aria-keyshortcuts={shortcut} className={`${DOCK_ITEM} ${className}`} {...rest}>
      {children}
      <span aria-hidden="true" className="dock-tip">
        {label}
        {shortcut && <kbd>{shortcut}</kbd>}
      </span>
    </button>
  )
})

export function DockDivider() {
  return <span aria-hidden="true" className="mx-1 h-6 w-px shrink-0 bg-hairline-strong" />
}
