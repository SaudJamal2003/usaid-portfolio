import { testimonials } from '../../content/site'

/* Real quotes only, each with a name, role and company Usaid has permission
   to show. Until there are some, the section renders nothing at all: no
   heading, no empty frame, no placeholder quote. */
export function Testimonials() {
  if (testimonials.length === 0) return null

  return (
    <section id="testimonials" className="mx-auto mt-section w-full max-w-page px-6 lg:px-8">
      <h2 className="font-display text-[clamp(32px,3.2vw,48px)] leading-[1.1] tracking-[-0.03em] text-ink">
        In their words
      </h2>
      <ul className="mt-10 grid gap-10 md:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
        {testimonials.map((t) => (
          <li key={t.name}>
            <figure>
              <blockquote className="text-[18px] leading-[1.6] text-ink">{t.quote}</blockquote>
              <figcaption className="mt-4 text-[16px] leading-6 text-ink-2">
                <span className="block font-medium text-ink">{t.name}</span>
                {t.role}, {t.company}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  )
}
