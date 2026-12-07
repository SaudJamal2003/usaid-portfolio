import { Hero } from "../components/home/Hero";
import { InkCounters } from "../components/home/InkCounters";
import { SHOW_STATS } from "../content/site";
import { Experience } from "../components/shared/Experience";
import { Recommendations } from "../components/home/Recommendations";
import { SiteFooter } from "../components/layout/SiteFooter";
import { SiteHeader } from "../components/layout/SiteHeader";
import { Work } from "../components/home/Work";
import { INK_LOOK, INK_REC_PANEL } from "../components/home/inkLook";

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
          {SHOW_STATS && <InkCounters />}
          {/* Outside the column (the carousel, when chosen, runs full-bleed).
              The cards in ink: a hand-drawn frame on the paper, ink chips. */}
          <Work look={INK_LOOK} />
          <div className={COLUMN}>
            <Recommendations panel={INK_REC_PANEL} />
            <Experience />
          </div>
        </main>
      </div>
      <SiteFooter />
    </>
  );
}
