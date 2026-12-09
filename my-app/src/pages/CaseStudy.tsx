import { WebCaseStudyTemplate } from '../components/caseStudy/template/WebCaseStudyTemplate'
import { PageFooter, PageHeader } from '../mode/chrome'
import { SkyStrip } from '../scene/SkyStrip'
import { findSnapshotCaseStudy } from '../content/snapshot'
import { ActionLink } from '../components/shared/ActionLink'
import { ReadingProgress } from '../components/shared/ReadingProgress'

/**
 * A case study authored as content blocks, from
 * src/content/snapshot/caseStudies.json.
 *
 * Shukar Hai keeps its hand-built page -- this route handles every other slug.
 */

export function CaseStudy({ slug }: { slug: string }) {
  const caseStudy = findSnapshotCaseStudy(slug)

  return (
    <>
      <div className="mx-auto w-full max-w-[1440px] overflow-x-clip bg-bg font-sans text-ink antialiased">
        <SkyStrip />
        <PageHeader />
        {caseStudy && <ReadingProgress />}

        <main id="main" tabIndex={-1} className="pt-24 outline-none">
          {caseStudy && caseStudy.category === 'APP' && (
            /* No design exists for App case studies yet -- title and client
               only, styled like the "isn't available" empty state below,
               deliberately not the full Web hero/meta/block treatment. */
            <section className="px-4 sm:px-6">
              <div className="mx-auto flex w-full max-w-[1240px] flex-col items-start gap-5">
                <h1 className="font-display text-[clamp(32px,3.89vw,56px)] font-medium leading-[1.107] tracking-[-0.0357em] text-ink text-balance">
                  {caseStudy.title}
                </h1>
                {caseStudy.client && (
                  <p className="font-display text-[clamp(18px,1.6vw,24px)] text-ink-3">
                    {caseStudy.client}
                  </p>
                )}
                <p className="font-display text-[clamp(18px,1.6vw,24px)] text-ink-2">Coming soon.</p>
              </div>
            </section>
          )}

          {caseStudy && caseStudy.category !== 'APP' && (
            <WebCaseStudyTemplate caseStudy={caseStudy} />
          )}

          {!caseStudy && (
            <section className="px-4 sm:px-6">
              <div className="mx-auto flex w-full max-w-[1240px] flex-col items-start gap-5">
                <h2 className="font-display text-[clamp(32px,3.89vw,56px)] font-medium leading-[1.107] tracking-[-0.0357em] text-ink text-balance">
                  This case study isn&rsquo;t available.
                </h2>
                <p className="font-display text-[clamp(18px,1.6vw,24px)] text-ink-2">
                  It may have moved, or it may not be published yet.
                </p>
                <ActionLink href="/#work">See all work</ActionLink>
              </div>
            </section>
          )}

        </main>
      </div>
      <PageFooter />
    </>
  )
}
