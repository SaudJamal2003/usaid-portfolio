import quoteMark from '../../assets/figma/shukar-quote.svg'
import founderPortrait from '../../assets/figma/shukar-testimonial.webp'

export function ShukarHaiTestimonial() {
  return (
    <section className="mt-[200px] px-4 sm:px-6">
      <div className="mx-auto flex w-full max-w-[1153px] flex-col gap-[64px]">
        <h2 className="font-display text-[clamp(40px,5.56vw,80px)] leading-[1.1] tracking-[-0.0375em] text-ink text-balance">
        What <span className="font-medium">Shukar Hai</span> had to say
      </h2>

      <figure className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2">
        <div className="relative aspect-[561/628] w-full overflow-hidden rounded-panel border border-hairline bg-panel shadow-card">
          <img
            src={founderPortrait}
            alt="Osamah Nasir, founder of Shukar Hai"
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
          />
        </div>

        <div className="flex flex-col gap-10 rounded-panel border border-hairline bg-surface px-6 py-10 lg:min-h-[628px]">
          <span
            aria-hidden
            className="block h-[76px] w-[76px] shrink-0 bg-ink opacity-10 [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]"
            style={{ maskImage: `url(${JSON.stringify(quoteMark)})` }}
          />
          <blockquote className="max-w-[501px] font-display text-[clamp(20px,1.94vw,28px)] leading-[1.4] tracking-[-0.02em] text-ink">
            The food was absolutely incredible from the very first bite. Every dish was fresh,
            flavorful, and beautifully presented, making the entire dining experience feel authentic
            and memorable. The staff was welcoming, the atmosphere was warm and inviting, and you
            could tell that every meal was prepared with genuine care. I’ll definitely be coming
            back and recommending this place to friends and family.
          </blockquote>
          </div>
        </figure>
      </div>
    </section>
  )
}
