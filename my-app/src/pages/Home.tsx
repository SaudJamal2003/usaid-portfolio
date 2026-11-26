import { ConnectCta } from "../components/shared/ConnectCta";
import { Hero } from "../components/home/Hero";
import { InTheirWords } from "../components/home/InTheirWords";
import { Journey } from "../components/shared/Journey";
import { Mentors } from "../components/home/Mentors";
import { SiteFooter } from "../components/layout/SiteFooter";
import { SiteHeader } from "../components/layout/SiteHeader";
import { Stats } from "../components/home/Stats";
import { Work } from "../components/home/Work";

export function Home() {
  return (
    <>
      {/* overflow-x-*clip*, not hidden: hidden computes overflow-y to auto, which
          makes this div a scroll container and stops the Journey rail's sticky
          viewport from ever pinning. clip cuts the same overflow without one. */}
      <div className="mx-auto w-full max-w-[1440px] overflow-x-clip bg-white font-sans text-ink antialiased">
        <SiteHeader current="Home" />
        <main className="pt-[130px]">
          <Hero />
          <Stats />
          <Work />
          <Journey />
          <hr className="mt-[100px] border-t border-hairline" />
          <Mentors />
          <InTheirWords />
          <ConnectCta />
        </main>
      </div>
      <SiteFooter />
    </>
  );
}
