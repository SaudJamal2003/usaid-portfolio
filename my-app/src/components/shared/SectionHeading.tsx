import type { ReactNode } from 'react'

/* The home page's section headings (Work, Experience, Experience's reuse
   on About, and /work's, which is an h1 there): one component, so they cannot drift apart. The display
   face at 32px on phones up to 48px, tight tracking, no rules or counters,
   no entrance motion. What follows a heading starts SECTION_BODY below it. */

export const SECTION_BODY = 'mt-10'

export function SectionHeading({ id, as: Tag = 'h2', children }: { id?: string; as?: 'h1' | 'h2'; children: ReactNode }) {
  return (
    <Tag id={id} className="font-display text-[clamp(32px,3.2vw,48px)] leading-[1.1] tracking-[-0.03em] text-ink">
      {children}
    </Tag>
  )
}
