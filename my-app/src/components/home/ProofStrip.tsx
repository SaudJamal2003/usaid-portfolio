import { isTodo, proof, type ProofFigure } from '../../content/site'

/* Replaces the old stats bento. Only figures Usaid has stated as fact; the
   TODO slots (products shipped, years designing) are left out until filled.
   Large figures, small labels, no icons. */
export function ProofStrip() {
  const figures = proof.filter((item): item is ProofFigure => !isTodo(item))
  if (figures.length === 0) return null

  return (
    <section aria-label="In numbers" className="mx-auto mt-16 w-full max-w-page px-6 lg:mt-20 lg:px-8">
      <dl className="flex flex-wrap gap-x-16 gap-y-8 border-t border-hairline pt-8">
        {figures.map((figure) => (
          <div key={figure.label} className="flex flex-col-reverse gap-2">
            <dt className="text-[16px] leading-6 text-ink-2">{figure.label}</dt>
            <dd className="font-display text-[clamp(40px,4vw,56px)] leading-none tracking-[-0.03em] text-ink tabular-nums">
              {figure.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
