import quoteMark from '../../../assets/figma/shukar-quote.svg'
import type { CmsBlock, CmsMedia } from '../../../content/types'

/** "What <name> had to say" -- the bolded name is the case study's own
 *  client/title, everything else is fixed template chrome. The reference has
 *  no separate attribution line (it's implied by the heading); this adds one
 *  only when the block actually has attribution/role filled in. */
export function WebTestimonial({ testimonial, name }: { testimonial?: CmsBlock; name: string }) {
  const quote = (testimonial?.data.quote as string) ?? ''
  const attribution = (testimonial?.data.attribution as string) ?? ''
  const role = (testimonial?.data.role as string) ?? ''
  const portrait = testimonial?.data.portrait as CmsMedia | null | undefined
  if (!quote.trim()) return null

  return (
    <section className="mt-[200px] px-4 sm:px-6">
      <div className="mx-auto flex w-full max-w-[1153px] flex-col gap-[64px]">
        <h2 className="font-display text-[clamp(40px,5.56vw,80px)] leading-[1.1] tracking-[-0.0375em] text-ink text-balance">
          What <span className="font-medium">{name}</span> had to say
        </h2>

        <figure className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2">
          {portrait && (
            <div className="relative aspect-[561/628] w-full overflow-hidden rounded-panel border border-hairline bg-panel shadow-card">
              <img src={portrait.url} alt={portrait.alt} loading="lazy" className="absolute inset-0 size-full object-cover" />
            </div>
          )}

          <div className="flex flex-col gap-10 rounded-panel border border-hairline bg-surface px-6 py-10 lg:min-h-[628px]">
            <span
              aria-hidden
              className="block h-[76px] w-[76px] shrink-0 bg-ink opacity-10 [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]"
              style={{ maskImage: `url(${JSON.stringify(quoteMark)})` }}
            />
            <blockquote className="max-w-[501px] font-display text-[clamp(20px,1.94vw,28px)] leading-[1.4] tracking-[-0.02em] text-ink">
              {quote}
            </blockquote>
            {(attribution.trim() || role.trim()) && (
              <p className="text-[16px] leading-6 text-ink-3">
                {attribution.trim()}
                {attribution.trim() && role.trim() && ' · '}
                {role.trim()}
              </p>
            )}
          </div>
        </figure>
      </div>
    </section>
  )
}
