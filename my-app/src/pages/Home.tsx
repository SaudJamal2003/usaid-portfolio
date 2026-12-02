import { ConnectCta } from "../components/shared/ConnectCta";
import { Hero } from "../components/home/Hero";
import { Experience } from "../components/shared/Experience";
import { ProofStrip } from "../components/home/ProofStrip";
import { Testimonials } from "../components/home/Testimonials";
import { SiteFooter } from "../components/layout/SiteFooter";
import { SiteHeader } from "../components/layout/SiteHeader";
import { Work } from "../components/home/Work";

/* overflow-x-*clip*, not hidden: hidden computes overflow-y to auto, which
   makes the div a scroll container and stops the Journey rail's sticky
   viewport from ever pinning. clip cuts the same overflow without one. */
const COLUMN = "mx-auto w-full max-w-[1440px] overflow-x-clip";

export function Home() {
  return (
    <>
      <div className="bg-bg font-sans text-ink antialiased">
        <main className="relative">
          <SiteHeader overScene />
          {/* Full-bleed: the rooftop scene runs edge to edge behind the hero. */}
          <Hero />
          <div className={COLUMN}>
            <ProofStrip />
          </div>
          {/* Outside the column: the case study carousel runs full-bleed. */}
          <Work />
          <div className={COLUMN}>
            <Experience />
            <Testimonials />
            <ConnectCta />
          </div>
        </main>
      </div>
      <SiteFooter />
    </>
  );
}
