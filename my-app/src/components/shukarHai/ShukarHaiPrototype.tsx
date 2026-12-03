import shukarHaiVideo from "../../assets/figma/shukar-hai-prototype.mp4";
import poster from "../../assets/figma/shukar-hai-prototype-poster.webp";
import { LoopVideo } from "../caseStudy/LoopVideo";

export function ShukarHaiPrototype() {
  return (
    <section className="mt-[200px] px-4 sm:px-6">
      <div className="mx-auto w-full max-w-[1395px] rounded-panel bg-panel px-6 py-16 sm:px-10 sm:py-20 lg:px-20 lg:py-[100px]">
        <div className="flex flex-col gap-10">
          <div className="flex max-w-[1225px] flex-col gap-6 lg:flex-row lg:gap-4">
            <h2 className="font-display text-[clamp(32px,3.89vw,56px)] leading-[1.107] tracking-[-0.0357em] text-ink lg:w-[695px] text-balance">
              <span className="font-medium">UI that went live</span>
              <br />
              Quickly know what I did
            </h2>
            <p className="font-display text-[clamp(20px,2.22vw,32px)] leading-[1.35] text-ink-2 lg:w-[512px]">
              The prototype video contains a representation of the whole Shukar
              Hai web design and interaction.
            </p>
          </div>

          <div className="overflow-hidden rounded-panel border border-hairline bg-surface shadow-card">
            <LoopVideo
              src={shukarHaiVideo}
              poster={poster}
              label="A screen recording of the redesigned Shukar Hai site, page by page"
              className="block h-auto w-full"
              width={1440}
              height={716}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
