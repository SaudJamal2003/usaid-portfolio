import { ConnectCta } from "../components/shared/ConnectCta";
import { Hero } from "../components/home/Hero";
import { InTheirWords } from "../components/home/InTheirWords";
import { Journey } from "../components/shared/Journey";
import { Mentors } from "../components/home/Mentors";
import { SiteFooter } from "../components/layout/SiteFooter";
import { SiteHeader } from "../components/layout/SiteHeader";
import { Stats } from "../components/home/Stats";
import { Work } from "../components/home/Work";

/* overflow-x-*clip*, not hidden: hidden computes overflow-y to auto, which
   makes the div a scroll container and stops the Journey rail's sticky
   viewport from ever pinning. clip cuts the same overflow without one. */
const COLUMN = "mx-auto w-full max-w-[1440px] overflow-x-clip";

export function Home() {
  return (
    <>
      <div className="bg-white font-sans text-ink antialiased">
        <div className={COLUMN}>
          <SiteHeader current="Home" />
        </div>
        <main className="pt-[130px]">
          <div className={COLUMN}>
            <Hero />
            <Stats />
          </div>
          {/* Outside the column: the case study carousel runs full-bleed. */}
          <Work />
          <div className={COLUMN}>
            <Journey />
            <hr className="mt-[100px] border-t border-hairline" />
            <Mentors />
            <InTheirWords />
            <ConnectCta />
          </div>
        </main>
      </div>
      <SiteFooter />
    </>
  );
}
