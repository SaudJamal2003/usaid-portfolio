/* "Worked with": the four employers Usaid has named, as plain text. Logos
   wait for his OK to use them (TODO(usaid) in site.ts). */
export function WorkedWith({ names }: { names: readonly string[] }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
      <p className="text-[14px] leading-5 text-ink-3">Worked with</p>
      <ul className="flex flex-wrap gap-x-5 gap-y-1">
        {names.map((name) => (
          <li key={name} className="text-[16px] font-medium leading-6 text-ink-2">
            {name}
          </li>
        ))}
      </ul>
    </div>
  )
}
