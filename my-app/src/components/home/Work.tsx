import { useContent } from '../../content/context'
import teaser from '../../assets/figma/work-teaser.webp'
import cricpr from '../../assets/figma/work-cricpr.png'
import karoCar from '../../assets/figma/work-karo-car.png'
import shukarHai from '../../assets/figma/work-shukar-hai.png'
import sprinto from '../../assets/figma/work-sprinto.png'
import { CaseStudyCarousel, type CarouselProject } from './work/CaseStudyCarousel'
import { FALLBACK_SLUGS, PROJECT_META, type ProjectMeta } from './work/projectMeta'
import { work } from '../../content/site'

type Project = {
  name: string
  description: string
  cover: string
  /** Case study page, where one has been built. */
  href?: string
}

/* Bundled fallback, used when the CMS is unreachable or returns nothing (§18). */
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

  /* Featured projects, in the order the CMS sets, otherwise the bundled list.
     Falls back to all published projects if nothing is marked featured, so the
     section can never empty itself just because the flag was cleared. */
  const fromCms = content?.projects.filter((project) => project.featured) ?? []
  const cmsProjects = fromCms.length > 0 ? fromCms : (content?.projects ?? [])

  const projects: CarouselProject[] =
    cmsProjects.length > 0
      ? cmsProjects.map((project) => ({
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
      <h2 className="px-4 text-center font-display text-[clamp(40px,5.56vw,80px)] leading-[1.1] tracking-[-0.05em] text-ink sm:px-6">
        My Latest Work
      </h2>

      {/* Pins to the viewport and scrolls sideways; its own top padding
          clears the fixed header. */}
      <CaseStudyCarousel projects={projects} />

      <div className="mt-10 flex flex-col items-center justify-center gap-[20px] px-4 sm:px-6 lg:mt-[60px]">
        <img src={teaser} alt="" loading="lazy" decoding="async" className="ink-drawing h-[162px] w-[165px] object-contain mix-blend-multiply" />
        <p className="text-center font-display text-[clamp(32px,3.9vw,56px)] leading-[1.119] tracking-[-0.05em] text-ink">
          New cases are on the way,
          <br />
          slowly but surely
        </p>
      </div>
    </section>
  )
}
