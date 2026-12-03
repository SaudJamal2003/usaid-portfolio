import { useCmsCaseStudy, type CaseStudyLoad } from '../cms'
import { WebCaseStudyTemplate } from '../components/caseStudy/template/WebCaseStudyTemplate'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { SkyStrip } from '../scene/SkyStrip'
import { findSnapshotCaseStudy } from '../content/snapshot'
import { ActionLink } from '../components/shared/ActionLink'

/**
 * A case study authored as content blocks.
 *
 * Shukar Hai keeps its hand-built page -- this route handles every other slug.
 * The study comes from the CMS when the integration is on, and from the bundled
 * snapshot otherwise (or when the CMS has nothing for the slug). A draft
 * preview only ever comes from the CMS.
 */

export function CaseStudy({ slug, previewToken }: { slug: string; previewToken?: string }) {
  const remote = useCmsCaseStudy(slug, previewToken)
  const bundled = previewToken ? null : findSnapshotCaseStudy(slug)
  const load: CaseStudyLoad =
    remote.state === 'missing' && bundled
      ? { state: 'ready', caseStudy: bundled, preview: false }
      : remote

  return (
    <>
      <div className="mx-auto w-full max-w-[1440px] overflow-x-clip bg-bg font-sans text-ink antialiased">
        <SkyStrip />
        <SiteHeader />

        <main className="pt-24">
          {load.state === 'ready' && load.preview && (
            <div className="mx-auto mb-10 w-full max-w-[1240px] px-4 sm:px-6">
              <p className="rounded-card bg-mint px-4 py-2 text-[16px] leading-6 text-ink">
                Preview: this is a draft and is not visible on the live site.
              </p>
            </div>
          )}

          {load.state === 'loading' && (
            <section className="px-4 sm:px-6">
              <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-6">
                <h1 className="font-display text-[clamp(40px,5.56vw,80px)] leading-[1.1] tracking-[-0.0375em] text-ink text-balance">
                  {' '}
                </h1>
              </div>
            </section>
          )}

          {load.state === 'ready' && load.caseStudy.category === 'APP' && (
            /* No design exists for App case studies yet -- title and client
               only, styled like the "isn't available" empty state below,
               deliberately not the full Web hero/meta/block treatment. */
            <section className="px-4 sm:px-6">
              <div className="mx-auto flex w-full max-w-[1240px] flex-col items-start gap-5">
                <h1 className="font-display text-[clamp(32px,3.89vw,56px)] font-medium leading-[1.107] tracking-[-0.0357em] text-ink text-balance">
                  {load.caseStudy.title}
                </h1>
                {load.caseStudy.client && (
                  <p className="font-display text-[clamp(18px,1.6vw,24px)] text-ink-3">
                    {load.caseStudy.client}
                  </p>
                )}
                <p className="font-display text-[clamp(18px,1.6vw,24px)] text-ink-2">Coming soon.</p>
              </div>
            </section>
          )}

          {load.state === 'ready' && load.caseStudy.category !== 'APP' && (
            <WebCaseStudyTemplate caseStudy={load.caseStudy} />
          )}

          {load.state === 'missing' && (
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
      <SiteFooter />
    </>
  )
}
