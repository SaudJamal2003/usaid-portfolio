import problemRecording from "../../assets/figma/problem-recording.mp4";
import poster from "../../assets/figma/problem-recording-poster.webp";
import { LoopVideo } from "../caseStudy/LoopVideo";

export function ShukarHaiChallenge() {
  return (
    <section className="mt-[200px] px-4 sm:px-6">
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-[60px]">
        <h2 className="font-display text-[clamp(32px,3.89vw,56px)] font-medium leading-[1.107] tracking-[-0.0357em] text-ink text-balance">
          Challenge, purpose and definition
        </h2>

        <div className="flex flex-col gap-12">
          <div className="flex flex-col gap-8 lg:flex-row lg:gap-16">
            <LoopVideo
              src={problemRecording}
              poster={poster}
              label="A short reaction clip of someone looking puzzled"
              width={480}
              height={404}
              className="h-[260px] w-full shrink-0 rounded-card border border-hairline object-cover object-top shadow-card lg:w-[400px]"
            />
            <div className="flex flex-col gap-3">
              <h3 className="font-display text-[clamp(28px,2.78vw,40px)] font-medium leading-[1.2] tracking-[-0.025em] text-ink-3 text-balance">
                The problem
              </h3>
              <div className="flex flex-col gap-4 font-display text-[clamp(20px,2.22vw,32px)] leading-[1.35] text-ink">
                <p>
                  Shukar Hai had a meaningful mission, but the digital
                  experience did not make its services easy to understand,
                  trust, or act on.
                </p>
                <p>
                  Users were introduced to purpose before they were given enough
                  clarity around what each offering involved, how the process
                  worked, and what would happen after they made a selection.
                </p>
              </div>
            </div>
          </div>

          <hr className="max-w-[1229px] border-t border-hairline" />

          <div className="flex flex-col gap-3">
            <h3 className="font-display text-[clamp(28px,2.78vw,40px)] font-medium leading-[1.2] tracking-[-0.025em] text-ink-3 text-balance">
              What was getting in the way?
            </h3>
            <div className="flex flex-col gap-4 font-display text-[clamp(20px,2.22vw,32px)] leading-[1.35] text-ink">
              <p>
                The challenge was not a lack of information. It was how that
                information was structured.
              </p>
              <p>
                Aqeeqah involved multiple decisions around animal selection,
                fulfilment, delivery, and checkout, while Dawat in a Box
                followed an entirely different batch-based journey. Both were
                being presented within the same platform without enough
                distinction between how they worked.
              </p>
              <p>
                The redesign therefore focused on creating clearer product
                journeys, surfacing trust at the right moments, and building one
                consistent system that could support both offerings without
                making them feel generic.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
