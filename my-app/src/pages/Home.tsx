import { Hero } from "../components/home/Hero";
import { InkCounters } from "../components/home/InkCounters";
import { Experience } from "../components/shared/Experience";
import { Testimonials } from "../components/home/Testimonials";
import { SiteFooter } from "../components/layout/SiteFooter";
import { SiteHeader } from "../components/layout/SiteHeader";
import { Work } from "../components/home/Work";
import { InkCaseFrame } from "../components/home/InkCaseFrame";

/* overflow-x-*clip*, not hidden: hidden computes overflow-y to auto, which
   makes the div a scroll container and stops the Journey rail's sticky
   viewport from ever pinning. clip cuts the same overflow without one. */
const COLUMN = "mx-auto w-full max-w-[1440px] overflow-x-clip";

export function Home() {
  return (
    <>
      <div className="bg-bg font-sans text-ink antialiased">
        <SiteHeader overScene />
        <main id="main" tabIndex={-1} className="relative outline-none">
          {/* The rooftop scene is a band under the header; the text and the
              stats sit below it. */}
          <Hero />
          <InkCounters />
          {/* Outside the column: the case study carousel runs full-bleed.
              The grid in ink: a hand-drawn frame on the paper, the serif. */}
          <Work
            frame={(card) => <InkCaseFrame seed={Number(card.number) * 97} />}
            slotClass=""
            titleClass="font-serif text-[19px] leading-6"
          />
          <div className={COLUMN}>
            <Experience />
            <Testimonials />
          </div>
        </main>
      </div>
      <SiteFooter />
    </>
  );
}
