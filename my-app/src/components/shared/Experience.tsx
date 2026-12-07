import { useContent } from '../../content/context'
import { optimisedSources } from '../../content/media'
import { experience, filled, type ExperienceEntry, type YearMonth } from '../../content/site'
import { SECTION_BODY, SectionHeading } from './SectionHeading'

/* Experience as a compact list: role, company and dates per row, bullets
   only where Usaid has written them. A role without bullets is simply a
   one-line row, so nothing reads as missing. Dates show only when both ends
   are real. */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const parse = (month: YearMonth) => {
  const [year, m] = month.split('-').map(Number)
  return { year, name: MONTHS[m - 1] }
}
/** "Jan '26" */
const short = (month: YearMonth) => {
  const { year, name } = parse(month)
  return `${name.slice(0, 3)} '${String(year).slice(-2)}`
}
/** "January 2026" */
const long = (month: YearMonth) => {
  const { year, name } = parse(month)
  return `${name} ${year}`
}

/** The role's period, shown and spoken; nothing unless both ends are real. */
function period(entry: ExperienceEntry) {
  const start = filled(entry.startMonth)
  const end = filled(entry.endMonth)
  if (!start || !end) return null
  const current = end === 'present'
  return {
    start: short(start),
    end: current ? 'Present' : short(end),
    current,
    spoken: `${long(start)} to ${current ? 'present' : long(end)}`,
  }
}

type ExperienceProps = {
  title?: string
  className?: string
}

export function Experience({ title = 'Experience', className = 'mt-section' }: ExperienceProps) {
  const content = useContent()
  const entries = content?.experience ?? []

  return (
    <section id="experience" className={`mx-auto w-full max-w-page px-6 lg:px-8 ${className}`}>
      <SectionHeading>{title}</SectionHeading>

      <ol className={`${SECTION_BODY} border-t border-hairline`}>
        {experience.map((entry) => {
          const dates = period(entry)
          const bullets = filled(entry.bullets) ?? []
          const match = entries.find((item) => item.company.toLowerCase() === entry.company.toLowerCase())
          const logo = match?.logo?.thumbUrl

          return (
            <li key={entry.company} className="border-b border-hairline py-6">
              <div className="grid grid-cols-[40px_minmax(0,1fr)] items-start gap-x-4 sm:grid-cols-[40px_minmax(0,1fr)_auto]">
                {logo ? (
                  <picture>
                    {optimisedSources(logo) && <source srcSet={optimisedSources(logo)!.webp} type="image/webp" />}
                    <img src={logo} alt="" width={40} height={40} loading="lazy" decoding="async" className="size-10 rounded-[8px] border border-hairline object-cover" />
                  </picture>
                ) : (
                  <span aria-hidden="true" className="size-10 rounded-[8px] bg-raised" />
                )}
                <div className="min-w-0">
                  <h3 className="text-[18px] font-medium leading-7 text-ink">{entry.role}</h3>
                  <p className="text-[16px] leading-6 text-ink-2">{entry.company}</p>
                </div>
                {dates && (
                  <p className="col-start-2 mt-1 text-[16px] leading-6 text-ink-3 tabular-nums sm:col-start-3 sm:mt-0 sm:text-right">
                    <span aria-hidden="true">
                      {dates.start} to <span className={dates.current ? 'text-positive' : undefined}>{dates.end}</span>
                    </span>
                    <span className="sr-only">{dates.spoken}</span>
                  </p>
                )}
              </div>

              {bullets.length > 0 && (
                <ul className="mt-4 ms-14 max-w-[44rem] list-disc space-y-2 ps-5 text-[16px] leading-[1.6] text-ink-2">
                  {bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
