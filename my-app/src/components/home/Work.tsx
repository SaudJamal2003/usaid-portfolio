import { useContent } from '../../content/context'
import teaser from '../../assets/figma/work-teaser.webp'
import cricpr from '../../assets/figma/work-cricpr.png'
import karoCar from '../../assets/figma/work-karo-car.png'
import shukarHai from '../../assets/figma/work-shukar-hai.png'
import sprinto from '../../assets/figma/work-sprinto.png'
import { CaseStudyCarousel, type CarouselProject } from './work/CaseStudyCarousel'
import { FALLBACK_SLUGS, PROJECT_META, type ProjectMeta } from './work/projectMeta'
import { work } from '../../content/site'
import { ActionLink } from '../shared/ActionLink'

type Project = {
  name: string
  description: string
  cover: string
  /** Case study page, where one has been built. */
  href?: string
}

/* Last-resort list, used only if content.json has no projects. */
const FALLBACK_PROJECTS: Project[] = [
  {
    name: 'Shukar hai',
    description:
      'Voice that finally works is here. Flow lets you create, code, message, and write at the speed of thought.',
    cover: shukarHai,
    href: '/work/shukar-hai',
  },
  {
    name: 'CricPR',
    description:
      'Voice that finally works is here. Flow lets you create, code, message, and write at the speed of thought, 4x faster than your keyboard.',
    cover: cricpr,
  },
  {
    name: 'Sprinto',
    description:
      'Voice that finally works is here. Flow lets you create, code, message, and write at the speed of thought, 4x faster than your keyboard.',
    cover: sprinto,
  },
  {
    name: 'Karo Car',
    description:
      'Voice that finally works is here. Flow lets you create, code, message, and write at the speed of thought.',
    cover: karoCar,
  },
]

/* Presentation details per project, plus the NDA flag from site content. */
function metaFor(slug: string): ProjectMeta {
  return { ...(PROJECT_META[slug] ?? {}), nda: work.ndaSlugs.includes(slug) }
}

export function Work() {
  const content = useContent()

  /* Featured projects, in content.json order, otherwise the last-resort list.
     Falls back to all published projects if nothing is marked featured, so the
     section can never empty itself just because the flag was cleared. */
  const featured = content?.projects.filter((project) => project.featured) ?? []
  const listed = featured.length > 0 ? featured : (content?.projects ?? [])

  const projects: CarouselProject[] =
    listed.length > 0
      ? listed.map((project) => ({
          slug: project.slug,
          name: project.title,
          description: project.shortDescription ?? '',
          cover: project.thumbnail?.url ?? '',
          href: project.caseStudySlug ? `/work/${project.caseStudySlug}` : undefined,
          meta: metaFor(project.slug),
        }))
      : FALLBACK_PROJECTS.map((project) => {
          const slug = FALLBACK_SLUGS[project.name] ?? project.name
          return { ...project, slug, meta: metaFor(slug) }
        })

  return (
    /* Full-bleed: Home renders this section outside its 1440px column, so the
       carousel runs to the edges of the window. */
    <section id="work" className="mt-section overflow-x-clip">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <hr className="ink-rule border-t" />
      </div>
      <h2 className="mt-14 px-4 text-center font-serif text-[clamp(44px,5.56vw,80px)] leading-[1.05] text-ink sm:px-6">
        My latest work
      </h2>

      {/* Pins to the viewport and scrolls sideways; its own top padding
          clears the fixed header. */}
      <CaseStudyCarousel projects={projects} />

      <div className="relative z-20 mt-8 flex justify-center px-4">
        <ActionLink href="/work" variant="secondary">
          All work
        </ActionLink>
      </div>

      <div className="mt-16 flex flex-col items-center justify-center gap-[20px] px-4 sm:px-6 lg:mt-[60px]">
        <img src={teaser} alt="" loading="lazy" decoding="async" className="ink-drawing h-[162px] w-[165px] object-contain mix-blend-multiply" />
        <p className="text-center font-serif text-[clamp(32px,3.9vw,56px)] leading-[1.1] text-ink">
          New cases are on the way,
          <br />
          slowly but surely
        </p>
      </div>
    </section>
  )
}
