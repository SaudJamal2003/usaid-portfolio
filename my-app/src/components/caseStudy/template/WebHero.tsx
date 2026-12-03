import { Fragment } from 'react'
import arrowUp from '../../../assets/figma/shukar-stat-arrow.svg'
import { optimisedSources } from '../../../content/media'
import type { CmsBlock, CmsMedia } from '../../../content/types'

/* Same fan/rotation geometry as the Shukar Hai reference -- every Web case
   study gets exactly 3 stat cards, always in this layout, so these
   position/tilt values are fixed template geometry, not per-case-study
   content. Cards stack and un-rotate below lg, same as the reference. */
const CARD_LAYOUT = [
  {
    place: 'lg:absolute lg:left-0 lg:top-[8px] lg:h-[301.067px] lg:w-[340.298px]',
    tilt: 'lg:rotate-[3.66deg]',
  },
  {
    place: 'lg:absolute lg:left-[308px] lg:top-0 lg:h-[299.353px] lg:w-[338.833px]',
    tilt: 'lg:-rotate-[3.34deg]',
  },
  {
    place: 'lg:absolute lg:left-[613.3px] lg:top-[8px] lg:h-[301.067px] lg:w-[340.298px]',
    tilt: 'lg:rotate-[3.66deg]',
  },
]

export function WebHero({
  title,
  subtitle,
  role,
  duration,
  scope,
  client,
  heroImage,
  statCards,
}: {
  title: string
  subtitle: string | null
  role: string | null
  duration: string | null
  scope: string | null
  client: string | null
  heroImage: CmsMedia | null
  statCards: CmsBlock[]
}) {
  const meta = [
    { label: 'Role', value: role },
    { label: 'Timeline', value: duration },
    { label: 'Scope', value: scope },
    { label: 'Client', value: client },
  ].filter((item) => item.value)

  return (
    <section className="px-4 sm:px-6">
      <div className="mx-auto flex w-full max-w-[1071px] flex-col items-center gap-[76px]">
        <header className="flex max-w-[575px] flex-col text-center">
          <h1 className="font-display text-[clamp(40px,4.6vw,64px)] font-medium leading-[1.25] tracking-[-0.045em] text-ink text-balance">
            {title}
          </h1>
          {subtitle && (
            <p className="font-display text-[clamp(18px,1.67vw,24px)] leading-[1.35] text-ink-2">
              {subtitle}
            </p>
          )}
        </header>

        <div className="flex w-full flex-col items-center gap-6">
          {meta.length > 0 && (
            <dl className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4 rounded-card border border-hairline bg-panel px-6 py-6 shadow-card lg:px-12">
              {meta.map((item, index) => (
                <Fragment key={item.label}>
                  {index > 0 && <div aria-hidden className="hidden h-[70px] w-px bg-hairline lg:block" />}
                  <div className="flex flex-col whitespace-nowrap font-display text-[clamp(18px,1.67vw,24px)] leading-[1.4] text-ink">
                    <dt className="text-[16px] font-medium leading-6 text-ink-2">{item.label}</dt>
                    <dd className="font-normal">{item.value}</dd>
                  </div>
                </Fragment>
              ))}
            </dl>
          )}

          {statCards.length > 0 && (
            <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:flex-wrap sm:justify-center lg:block lg:h-[309.07px] lg:w-[953.6px]">
              {statCards.map((block, index) => {
                const layout = CARD_LAYOUT[index % CARD_LAYOUT.length]
                const value = (block.data.value as string) ?? ''
                const cardTitle = (block.data.title as string) ?? ''
                const description = (block.data.description as string) ?? ''
                return (
                  <div key={block.id} className={`flex items-center justify-center ${layout.place}`}>
                    <div className={layout.tilt}>
                      <article className="flex w-[323px] flex-col gap-4 rounded-panel border border-hairline bg-panel p-8 shadow-card lg:w-[300px] lg:p-7">
                        <div className="flex items-center gap-4">
                          <img src={arrowUp} alt="" className="size-16 shrink-0 -rotate-90" />
                          <p className="font-display text-[64px] font-semibold leading-none tracking-[-0.03em] text-ink">{value}</p>
                        </div>
                        <div className="flex flex-col gap-2">
                          <p className="font-display text-[20px] font-medium leading-[1.3] text-ink">{cardTitle}</p>
                          <p className="text-[14px] leading-5 text-ink-2">{description}</p>
                        </div>
                      </article>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {heroImage && <HeroImage image={heroImage} />}
      </div>
    </section>
  )
}

/* The cover, in its AVIF or WebP copy when the snapshot has one, inside the
   same rounded frame as the other case-study images. Eager and high
   priority: it is the largest thing above the fold. */
function HeroImage({ image }: { image: CmsMedia }) {
  const sources = optimisedSources(image.url)
  return (
    <picture className="block w-full overflow-hidden rounded-panel">
      {sources && <source type="image/avif" srcSet={sources.avif} />}
      {sources && <source type="image/webp" srcSet={sources.webp} />}
      <img
        src={image.url}
        alt={image.alt}
        width={image.width ?? undefined}
        height={image.height ?? undefined}
        fetchPriority="high"
        className="block h-auto w-full"
      />
    </picture>
  )
}
