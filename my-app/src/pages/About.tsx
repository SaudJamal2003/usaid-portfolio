import { AboutIntro } from "../components/about/AboutIntro";
import { ConnectCta } from "../components/shared/ConnectCta";
import { Experience } from "../components/shared/Experience";
import { LifeOutsideFigma } from "../components/about/LifeOutsideFigma";
import { Mentors } from "../components/home/Mentors";
import { SiteFooter } from "../components/layout/SiteFooter";
import { SiteHeader } from "../components/layout/SiteHeader";

/* Figma "Desktop - 6" (1:6674). Only the intro and the collage are new — the
   bar, the journey rail and the connect block are the same components the home
   page uses, re-spaced to this layout. */
export function About() {
  return (
    <>
      {/* overflow-x-*clip*, not hidden: hidden computes overflow-y to auto, which
          makes this div a scroll container and stops the Journey rail's sticky
          viewport from ever pinning. clip cuts the same overflow without one. */}
      <div className="mx-auto w-full max-w-[1440px] overflow-x-clip bg-bg font-sans text-ink antialiased">
        <SiteHeader current="About" className="h-[110px]" />
        <main className="pt-[110px]">
          <AboutIntro />
          <hr className="mt-[164px] border-t border-hairline" />
          <Experience title="The journey so far" className="mt-[184px]" />
          <LifeOutsideFigma />
          {/* Moved here from the home page, unchanged. */}
          <hr className="mt-[100px] border-t border-hairline" />
          <Mentors />
          <ConnectCta className="mt-[231px]" />
        </main>
      </div>
      <SiteFooter />
    </>
  );
}
