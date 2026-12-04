import { experience, proof } from '../../content/site'

/* The default home's numbers, as plain cards for now (the glass cards with
   their count-up come later). Real figures only: the QuickPass numbers
   from content/site.ts and the companies Usaid has worked at. The years
   slot stays hidden until Usaid gives the year he started. */

export function DefaultStats() {
  const stats = [
    proof.quickPassDownloads,
    proof.quickPassSocieties,
    { value: experience.length, label: experience.length === 1 ? 'company' : 'companies' },
  ].filter((s) => s.value > 0)

  return (
    <section aria-label="In numbers" className="mx-auto mt-section-sm w-full max-w-page px-6 lg:px-8">
      <ul className="flex flex-wrap justify-center gap-4">
        {stats.map((stat) => (
          <li
            key={stat.label}
            className="flex min-w-[200px] flex-1 basis-[200px] flex-col items-center rounded-[20px] border border-hairline bg-surface px-6 py-7 text-center shadow-[var(--shadow-soft)] sm:max-w-[280px]"
          >
            <span className="font-display text-[48px] font-medium leading-none tracking-[-0.05em] text-ink tabular-nums">
              {stat.value.toLocaleString('en-US')}
              {'suffix' in stat ? stat.suffix : ''}
            </span>
            <span className="mt-3 text-[16px] leading-6 text-ink-2">{stat.label}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
