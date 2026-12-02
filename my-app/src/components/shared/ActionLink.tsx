import type { MouseEvent, ReactNode } from 'react'
import { handleLinkClick } from '../../router'

type ActionLinkProps = {
  href: string
  variant?: 'primary' | 'secondary'
  children: ReactNode
  className?: string
  /** For links that leave the site (a PDF, a mail client). */
  external?: boolean
}

/* The site's one primary button and its secondary partner. Primary is the
   accent fill with the ink keyline the header has always had; secondary is
   the quiet surface version. Same height and radius, so a pair sits level. */
const BASE =
  'inline-flex h-12 shrink-0 items-center justify-center rounded-[12px] px-6 text-[16px] font-semibold leading-none ' +
  'transition-[background-color,transform] duration-[var(--duration-hover)] ease-[var(--ease-settle)] active:translate-y-px'

const VARIANTS = {
  primary: 'border-3 border-ink bg-accent text-on-accent hover:bg-accent-hover',
  secondary: 'border border-hairline-strong bg-surface text-ink hover:bg-raised',
}

export function ActionLink({ href, variant = 'primary', children, className = '', external }: ActionLinkProps) {
  return (
    <a
      href={href}
      {...(external
        ? { target: '_blank', rel: 'noreferrer' }
        : { onClick: (e: MouseEvent<HTMLElement>) => handleLinkClick(e, href) })}
      className={`${BASE} ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </a>
  )
}
