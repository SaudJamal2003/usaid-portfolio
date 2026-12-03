import type { CmsBlock } from '../../../content/types'
import { RichText } from '../RichText'

/**
 * "Challenge, purpose and definition" -- the outer heading is fixed template
 * chrome (every Web case study uses this exact wording, matching the
 * reference), the two sub-sections' own headings and copy come from content
 * via the IMAGE_TEXT (problem) and TEXT (friction) blocks.
 */
export function WebProblem({ problem, friction }: { problem?: CmsBlock; friction?: CmsBlock }) {
  const problemHeading = (problem?.data.heading as string) ?? ''
  const problemContent = (problem?.data.content as string) ?? ''
  const problemMedia = problem?.data.media as { url: string; alt: string } | null | undefined

  const frictionHeading = (friction?.data.heading as string) ?? ''
  const frictionContent = (friction?.data.content as string) ?? ''

  if (!problemContent.trim() && !frictionContent.trim()) return null

  return (
    <section className="mt-[200px] px-4 sm:px-6">
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-[60px]">
        <h2 className="font-display text-[clamp(32px,3.89vw,56px)] font-medium leading-[1.107] tracking-[-0.0357em] text-ink text-balance">
          Challenge, purpose and definition
        </h2>

        <div className="flex flex-col gap-12">
          {problemContent.trim() && (
            <div className="flex flex-col gap-8 lg:flex-row lg:gap-16">
              {problemMedia && (
                <img
                  src={problemMedia.url}
                  alt={problemMedia.alt}
                  className="h-[260px] w-full shrink-0 rounded-card border border-hairline object-cover object-top shadow-card lg:w-[400px]"
                />
              )}
              <div className="flex flex-col gap-3">
                {problemHeading.trim() && (
                  <h3 className="font-display text-[clamp(28px,2.78vw,40px)] font-medium leading-[1.2] tracking-[-0.025em] text-ink-3 text-balance">
                    {problemHeading}
                  </h3>
                )}
                <div className="font-display text-[clamp(20px,2.22vw,32px)] leading-[1.35] text-ink">
                  <RichText html={problemContent} />
                </div>
              </div>
            </div>
          )}

          {problemContent.trim() && frictionContent.trim() && (
            <hr className="max-w-[1229px] border-t border-hairline" />
          )}

          {frictionContent.trim() && (
            <div className="flex flex-col gap-3">
              {frictionHeading.trim() && (
                <h3 className="font-display text-[clamp(28px,2.78vw,40px)] font-medium leading-[1.2] tracking-[-0.025em] text-ink-3 text-balance">
                  {frictionHeading}
                </h3>
              )}
              <div className="font-display text-[clamp(20px,2.22vw,32px)] leading-[1.35] text-ink">
                <RichText html={frictionContent} />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
