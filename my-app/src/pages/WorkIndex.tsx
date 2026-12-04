import { useEffect, useRef, type MouseEvent } from 'react'
import { useContent } from '../content/context'
import { bestSingleSource, optimisedSources } from '../content/media'
import { person, work } from '../content/site'
import { useClientState } from '../lib/hydration'
import { handleLinkClick } from '../router'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { toWorkProject, type WorkProject } from '../components/work/projects'
import type { MotionCard, WorkMotion } from '../components/work/workMotion'

/* /work: every project, two to a row (one on phones). Each card is a media
   plate (paper mat, ink frame), the name in the serif, a one-line outcome,
   tags and the way in. Built from content.json, so it grows with the
   content. NDA projects follow work.ndaSlugs (site.ts): blurred cover, an
   email instead of a case study. Cards with no case study yet show only
   in development (work.showWithoutCaseStudy).

   Desktop with motion allowed: the plates are drawn in WebGL and bend,
   blur and stipple away in the outer band of the viewport, the text fades
   with them, videos play when centred or hovered (components/work/
   workMotion.ts, workPlanes.ts). Under 768px and with reduced motion:
   plain stacked cards, and a video waits for its play button. */

const MOTION_QUERY = '(min-width: 768px) and (prefers-reduced-motion: no-preference)'

const NDA_BLUR_PX = 24
const ndaMailto = (name: string) => `mailto:${person.email}?subject=${encodeURIComponent(`${name} (under NDA)`)}`

function Plate({ project, motion }: { project: WorkProject; motion: boolean }) {
  const focus = project.meta.focus ?? { x: 0.5, y: 0.5 }
  const sources = optimisedSources(project.cover)
  const crop = {
    objectPosition: `${focus.x * 100}% ${focus.y * 100}%`,
    transform: `scale(${project.meta.zoom ?? 1.08})`,
    transformOrigin: `${focus.x * 100}% ${focus.y * 100}%`,
  }
  const video = !project.meta.nda && project.meta.video
  const img = (
    <img
      src={project.cover}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      className="absolute inset-0 size-full object-cover"
      style={{
        ...(project.meta.nda && { filter: `blur(${NDA_BLUR_PX}px)` }),
        ...crop,
      }}
    />
  )
  return (
    <div data-plate className="paper-mat aspect-[16/10] w-full overflow-hidden">
      <span className="paper-mat-cover relative block size-full overflow-hidden">
        {sources ? (
          <picture className="contents">
            <source srcSet={sources.avif} type="image/avif" />
            <source srcSet={sources.webp} type="image/webp" />
            {img}
          </picture>
        ) : (
          img
        )}
        {video && (
          <video
            src={video}
            poster={bestSingleSource(project.cover)}
            muted
            loop
            playsInline
            // Desktop with motion: played and paused by workMotion.ts.
            // Otherwise it waits for its own play button.
            {...(motion ? { preload: 'metadata' } : { controls: true, preload: 'none' })}
            aria-label={`${project.name}, a short video`}
            className="absolute inset-0 size-full object-cover"
            style={crop}
          />
        )}
      </span>
    </div>
  )
}

function WorkCard({ project, motion }: { project: WorkProject; motion: boolean }) {
  const nda = project.meta.nda === true
  const href = nda ? ndaMailto(project.name) : project.href
  const outcome = nda ? 'Under NDA, email me for details' : project.outcome
  const titleId = `work-${project.slug}`
  const hasVideo = !nda && !!project.meta.video
  return (
    <article
      aria-labelledby={titleId}
      data-work-card
      // A card with nowhere to go still takes keyboard focus, so every card
      // can be reached and read.
      {...(!href && { tabIndex: 0 })}
      className="work-card group flex flex-col"
    >
      {/* The plate is a second, mouse-only way in, except around a video:
          its controls can't sit inside a link. */}
      {href && !hasVideo ? (
        <a
          href={href}
          tabIndex={-1}
          aria-hidden="true"
          {...(!nda && { onClick: (e: MouseEvent<HTMLElement>) => handleLinkClick(e, href) })}
          className="block"
        >
          <Plate project={project} motion={motion} />
        </a>
      ) : (
        <Plate project={project} motion={motion} />
      )}
      <div data-work-text className="mt-5 flex flex-col gap-3">
        <h2 id={titleId} className="font-serif text-[clamp(30px,2.6vw,38px)] leading-[1.05] text-ink">
          {project.name}
        </h2>
        {outcome && <p className="max-w-[34rem] text-[17px] leading-[1.5] text-ink-2">{outcome}</p>}
        {project.meta.tags && project.meta.tags.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Tags">
            {project.meta.tags.map((tag) => (
              <li key={tag} className="ink-tag rounded-[6px] px-2 py-0.5 text-[14px] leading-5">
                {tag}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-1">
          {href ? (
            <a
              href={href}
              {...(!nda && { onClick: (e: MouseEvent<HTMLElement>) => handleLinkClick(e, href) })}
              className="work-link inline-flex min-h-11 items-center text-[16px] font-semibold text-accent-text underline decoration-1 underline-offset-[5px]"
            >
              {nda ? 'Email me for details' : 'Read the case study'}
              <span className="sr-only">{`: ${project.name}`}</span>
            </a>
          ) : (
            <p className="inline-flex min-h-11 items-center text-[16px] text-ink-3">Case study coming soon</p>
          )}
        </div>
      </div>
    </article>
  )
}

export function WorkIndex() {
  const content = useContent()
  const projects = (content?.projects ?? [])
    .map(toWorkProject)
    .filter((project) => work.showWithoutCaseStudy || project.href || project.meta.nda)
  const [motion, setMotion] = useClientState(false, () => window.matchMedia(MOTION_QUERY).matches)
  const gridRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)

  // Follow the breakpoint and the motion preference.
  useEffect(() => {
    const query = window.matchMedia(MOTION_QUERY)
    const sync = () => setMotion(query.matches)
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [setMotion])

  const projectKey = projects.map((p) => p.slug).join(',')
  useEffect(() => {
    const grid = gridRef.current
    const host = canvasRef.current
    if (!motion || !grid || !host) return
    let controller: WorkMotion | null = null
    let cancelled = false
    const cards: MotionCard[] = [...grid.querySelectorAll<HTMLElement>('[data-work-card]')].flatMap((card, i) => {
      const project = projects[i]
      const plate = card.querySelector<HTMLElement>('[data-plate]')
      const image = plate?.querySelector('img')
      if (!project || !plate || !image) return []
      return [
        {
          card,
          text: card.querySelector<HTMLElement>('[data-work-text]'),
          item: {
            plate,
            image,
            video: plate.querySelector('video') ?? undefined,
            focus: project.meta.focus ?? { x: 0.5, y: 0.5 },
            zoom: project.meta.zoom ?? 1.08,
            nda: project.meta.nda === true,
          },
        },
      ]
    })
    void import('../components/work/workMotion').then(({ WorkMotion }) => {
      if (!cancelled) controller = new WorkMotion(cards, host)
    })
    return () => {
      cancelled = true
      controller?.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- projectKey stands in for projects
  }, [motion, projectKey])

  return (
    <>
      <div className="mx-auto w-full max-w-[1440px] overflow-x-clip bg-bg font-sans text-ink antialiased">
        <SiteHeader />
        <main className="px-6 pb-section pt-10 lg:px-8 lg:pt-16">
          <header className="mx-auto max-w-[1200px] text-center">
            <h1 className="font-serif text-[clamp(52px,6.4vw,96px)] font-normal leading-[1] text-ink">All work</h1>
            <p className="mt-4 text-[18px] text-ink-2">
              {projects.length} {projects.length === 1 ? 'project' : 'projects'}
            </p>
            <hr className="ink-rule mt-12 border-t" />
          </header>
          <div ref={gridRef} data-work-grid className="mx-auto mt-14 grid max-w-[1200px] grid-cols-1 gap-x-10 gap-y-20 md:grid-cols-2 lg:gap-x-14">
            {projects.map((project) => (
              <WorkCard key={project.slug} project={project} motion={motion} />
            ))}
          </div>
        </main>
      </div>
      {/* The WebGL plates (desktop with motion only), under the header and dock. */}
      <div ref={canvasRef} data-work-canvas aria-hidden="true" className="pointer-events-none fixed inset-0 z-[1]" />
      <SiteFooter />
    </>
  )
}
