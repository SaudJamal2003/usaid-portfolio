import { ShukarHaiChallenge } from '../components/shukarHai/ShukarHaiChallenge'
import { ShukarHaiExplorations } from '../components/shukarHai/ShukarHaiExplorations'
import { ShukarHaiGallery } from '../components/shukarHai/ShukarHaiGallery'
import { ShukarHaiIntro } from '../components/shukarHai/ShukarHaiIntro'
import { ShukarHaiPrototype } from '../components/shukarHai/ShukarHaiPrototype'
import { ShukarHaiResearch } from '../components/shukarHai/ShukarHaiResearch'
import { ShukarHaiTestimonial } from '../components/shukarHai/ShukarHaiTestimonial'
import { PageFooter, PageHeader } from '../mode/chrome'
import { ReadingProgress } from '../components/shared/ReadingProgress'
import { SkyStrip } from '../scene/SkyStrip'

/* Hidden until Usaid confirms the quote is real and his client's words. */
const SHOW_TESTIMONIAL = false

/* Figma "Desktop - 5" (1:4279). The bar, the connect block and the footer are
   the same components the other two pages use; everything between them is the
   case study itself. */
export function ShukarHai() {
  return (
    <>
      <div className="mx-auto w-full max-w-[1440px] overflow-x-clip bg-bg font-sans text-ink antialiased">
        <SkyStrip />
        <PageHeader />
        <ReadingProgress />
        <main id="main" tabIndex={-1} className="pt-24 outline-none">
          <ShukarHaiIntro />
          <hr className="mt-[156px] border-t border-hairline" />
          <ShukarHaiChallenge />
          <ShukarHaiResearch />
          <ShukarHaiExplorations />
          <ShukarHaiPrototype />
          <ShukarHaiGallery />
          {SHOW_TESTIMONIAL && <ShukarHaiTestimonial />}
        </main>
      </div>
      <PageFooter />
    </>
  )
}
