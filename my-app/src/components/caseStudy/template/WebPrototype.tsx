import type { CmsBlock, CmsMedia } from '../../../content/types'
import { LoopVideo } from '../LoopVideo'

/** "UI that went live" is fixed template chrome -- every Web case study
 *  uses this heading; the video and its caption come from content. */
export function WebPrototype({ prototype }: { prototype?: CmsBlock }) {
  const media = prototype?.data.media as CmsMedia | null | undefined
  const externalUrl = prototype?.data.externalUrl as string | undefined
  const caption = (prototype?.data.caption as string) ?? ''
  const source = media?.url ?? (externalUrl?.trim() || null)
  if (!source) return null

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
            {caption.trim() && (
              <p className="font-display text-[clamp(20px,2.22vw,32px)] leading-[1.35] text-ink-2 lg:w-[512px]">{caption}</p>
            )}
          </div>

          <div className="overflow-hidden rounded-panel border border-hairline bg-surface shadow-card">
            <LoopVideo
              src={source}
              label={media?.alt || caption || 'A recording of the shipped interface'}
              className="block h-auto w-full"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
