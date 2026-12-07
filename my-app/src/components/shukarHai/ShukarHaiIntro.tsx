import { Fragment } from 'react'
import arrowUp from '../../assets/figma/shukar-stat-arrow.svg'
import heroMockup from '../../assets/figma/shukar-hero-mockup.webp'
import heroMockup800 from '../../assets/figma/shukar-hero-mockup-800.webp'
import heroMockup1200 from '../../assets/figma/shukar-hero-mockup-1200.webp'

const META = [
  { label: 'Role', value: 'UX Designer' },
  { label: 'Timeline', value: 'Apr - Jun 2025' },
  { label: 'Scope', value: 'Design revamp' },
  { label: 'Client', value: 'Osamah Nasir' },
]

const OUTCOME_BLURB =
  'Fewer residents abandoned payments mid flow, particularly during card transactions where external redirects had previously introduced friction.'

/* Hidden until Usaid confirms where each figure comes from. The cards stay
   in the code so they can come back by flipping this to true; each one still
   needs its own source and its own blurb (all three share OUTCOME_BLURB, which
   is about payments). */
const SHOW_OUTCOMES = false

/* Figma lays the three cards out as a fanned, overlapping group. The `place`
   classes only kick in at lg, where there is room for the fan; below that the
   cards stack and un-rotate so the 14px body copy stays readable. */
const OUTCOMES = [
  {
    value: '47%',
    title: 'Increase in conversion rate',
    place: 'lg:absolute lg:left-0 lg:top-[8px] lg:h-[301.067px] lg:w-[340.298px]',
    tilt: 'lg:rotate-[3.66deg]',
  },
  {
    value: '65%',
    title: 'Faster task completion',
    place: 'lg:absolute lg:left-[308px] lg:top-0 lg:h-[299.353px] lg:w-[338.833px]',
    tilt: 'lg:-rotate-[3.34deg]',
  },
  {
    value: '47%',
    title: 'User satisfaction score',
    place: 'lg:absolute lg:left-[613.3px] lg:top-[8px] lg:h-[301.067px] lg:w-[340.298px]',
    tilt: 'lg:rotate-[3.66deg]',
  },
]

export function ShukarHaiIntro() {
  return (
    <section className="px-4 sm:px-6">
      <div className="mx-auto flex w-full max-w-[1071px] flex-col items-center gap-[76px]">
        <header className="flex max-w-[575px] flex-col text-center">
          <h1 className="font-display text-[clamp(40px,4.6vw,64px)] font-medium leading-[1.25] tracking-[-0.045em] text-ink text-balance">
            Shukar Hai
          </h1>
          <p className="font-display text-[clamp(18px,1.67vw,24px)] leading-[1.35] text-ink-2">
            Shukar Hai turns an everyday moment of gratitude into a meal for someone who rarely gets
            to choose what they eat. But the brand sits in an unusual space, somewhere between
            business and social enterprise.
          </p>
        </header>

        <div className="flex w-full flex-col items-center gap-[24px]">
          <dl className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4 rounded-card border border-hairline bg-panel px-6 py-6 shadow-card lg:px-12">
            {META.map((item, index) => (
              <Fragment key={item.label}>
                {index > 0 && (
                  <div aria-hidden className="hidden h-[70px] w-px bg-hairline lg:block" />
                )}
                <div className="flex flex-col whitespace-nowrap font-display text-[clamp(18px,1.67vw,24px)] leading-[1.4] text-ink">
                  <dt className="text-[16px] font-medium leading-6 text-ink-2">{item.label}</dt>
                  <dd className="font-normal">{item.value}</dd>
                </div>
              </Fragment>
            ))}
          </dl>

          {SHOW_OUTCOMES && (
          <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:flex-wrap sm:justify-center lg:block lg:h-[309.07px] lg:w-[953.6px]">
            {OUTCOMES.map((outcome) => (
              <div key={outcome.title} className={`flex items-center justify-center ${outcome.place}`}>
                <div className={outcome.tilt}>
                  <article className="flex w-[323px] flex-col gap-4 rounded-panel border border-hairline bg-panel p-8 shadow-card lg:w-[300px] lg:p-7">
                    <div className="flex items-center gap-4">
                      <img src={arrowUp} alt="" className="size-16 shrink-0 -rotate-90" />
                      <p className="font-display text-[64px] font-semibold leading-none tracking-[-0.03em] text-ink">
                        {outcome.value}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <p className="font-display text-[20px] font-medium leading-[1.3] text-ink">
                        {outcome.title}
                      </p>
                      <p className="text-[14px] leading-5 text-ink-2">
                        {OUTCOME_BLURB}
                      </p>
                    </div>
                  </article>
                </div>
              </div>
            ))}
          </div>
          )}
        </div>

        <img
          src={heroMockup}
          srcSet={`${heroMockup800} 800w, ${heroMockup1200} 1200w, ${heroMockup} 2142w`}
          sizes="(min-width: 1119px) 1071px, calc(100vw - 32px)"
          alt="The redesigned Shukar Hai homepage shown on a laptop, with the Dawat-in-a-box donation panel open"
          className="h-auto w-full"
          width={1071}
          height={602}
          fetchPriority="high"
        />
      </div>
    </section>
  )
}
