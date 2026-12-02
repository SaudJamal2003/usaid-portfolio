import portraitFallback from '../../assets/figma/hero-portrait.png'
import type { ReactNode } from 'react'
import { useContent } from '../../content/context'
import { optimisedSources } from '../../content/media'
import { audiences, contact, filled, hero, person } from '../../content/site'
import { handleLinkClick } from '../../router'
import { ActionLink } from '../shared/ActionLink'
import { AudienceTabs, type Audience } from './hero/AudienceTabs'
import { HeroNote } from './hero/HeroNote'
import { WorkedWith } from './hero/WorkedWith'
import { TypingWord } from './TypingWord'
import { useWordRotation } from './useWordRotation'
import { Scene } from '../../scene/Scene'

const WORDS = hero.words.map((w) => w.word)
const NOTES = hero.words.map((w) => w.note)

/* Case studies with a page, for the Recruiters tab, until Usaid picks his
   top three (TODO in site.ts). */
const FALLBACK_CASE_STUDIES = [{ name: 'Shukar hai', href: '/work/shukar-hai' }]

function Actions({ children }: { children: ReactNode }) {
  return <div className="mt-6 flex flex-wrap gap-3">{children}</div>
}

function Portrait({ src, noteIndex }: { src: string; noteIndex: number }) {
  const sources = optimisedSources(src)
  return (
    <div className="pointer-events-auto relative mx-auto w-3/5 max-w-[440px] lg:w-full">
      {/* portrait-frame: paper under the photo in night mode (index.css). */}
      <div className="portrait-frame relative aspect-[574/511]">
        <picture>
          {sources && (
            <>
              <source srcSet={sources.avif} type="image/avif" />
              <source srcSet={sources.webp} type="image/webp" />
            </>
          )}
          <img
            src={src}
            alt="Portrait of Usaid Ahmed"
            width={574}
            height={511}
            fetchPriority="high"
            // The photo sits on opaque white; multiply lets the paper show
            // through. Night mode needs a transparent cutout (TODO(usaid)).
            className="absolute inset-0 size-full object-contain mix-blend-multiply"
          />
        </picture>
      </div>
      <HeroNote notes={NOTES} index={noteIndex} className="absolute -top-4 -left-6 sm:-left-10 lg:top-0 lg:left-0 xl:-left-16" />
    </div>
  )
}

export function Hero() {
  const content = useContent()
  const index = useWordRotation(WORDS.length)
  const portrait = content?.hero?.portrait?.url ?? portraitFallback

  const caseStudies =
    content?.projects
      .filter((p) => p.caseStudySlug)
      .map((p) => ({ name: p.title, href: `/work/${p.caseStudySlug}` })) ?? FALLBACK_CASE_STUDIES

  const resume = filled(contact.resumeUrl)
  const recruiter = audiences.recruiters
  const clients = audiences.clients
  const recruiterFacts = [filled(recruiter.years), filled(recruiter.domains)].filter(Boolean)
  const startProject =
    filled(clients.startProjectUrl) ??
    `mailto:${person.email}?subject=${encodeURIComponent('A project for Usaid')}`
  const availability = content?.settings?.availabilityLabel

  const tabs: Audience[] = [
    {
      id: 'everyone',
      label: 'For everyone',
      panel: (
        <>
          <p className="max-w-[34rem] text-[18px] leading-[1.55] text-ink-2 lg:text-[20px]">{hero.intro}</p>
          <Actions>
            <ActionLink href="#work">See my work</ActionLink>
            {resume && (
              <ActionLink href={resume} variant="secondary" external>
                Resume
              </ActionLink>
            )}
          </Actions>
        </>
      ),
    },
    {
      id: 'recruiters',
      label: 'Recruiters',
      panel: (
        <>
          <p className="max-w-[34rem] text-[18px] leading-[1.55] text-ink-2 lg:text-[20px]">
            {person.title} at {person.company}, {person.city}.
            {recruiterFacts.length > 0 && ` ${recruiterFacts.join('. ')}.`}
            {filled(recruiter.openTo) && <span className="block">{filled(recruiter.openTo)}</span>}
          </p>
          <div className="mt-4 flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <p className="text-[14px] leading-5 text-ink-3">Case studies</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              {caseStudies.map((study) => (
                <li key={study.href}>
                  <a
                    href={study.href}
                    onClick={(e) => handleLinkClick(e, study.href)}
                    className="text-[16px] font-medium leading-6 text-ink underline decoration-accent decoration-2 underline-offset-4 transition-colors duration-[var(--duration-hover)] hover:text-accent-text"
                  >
                    {study.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <Actions>
            {resume ? (
              <ActionLink href={resume} external>
                Resume
              </ActionLink>
            ) : (
              <ActionLink href="#work">See my work</ActionLink>
            )}
          </Actions>
        </>
      ),
    },
    {
      id: 'clients',
      label: 'Clients',
      panel: (
        <>
          <p className="max-w-[34rem] text-[18px] leading-[1.55] text-ink-2 lg:text-[20px]">
            {availability ? `${availability}.` : hero.intro}
            {filled(clients.proof) && <span className="block">{filled(clients.proof)}</span>}
          </p>
          <Actions>
            <ActionLink href={startProject} external={!startProject.startsWith('mailto:')}>
              Start a project
            </ActionLink>
            <ActionLink href="#work" variant="secondary">
              See my work
            </ActionLink>
          </Actions>
        </>
      ),
    },
  ]

  return (
    /* The rooftop scene runs full-bleed across the top (--band-h). On desktop
       the tab row and the headline sit on its calm sky, in colours the theme
       engine picks to stay at 4.5:1; the intro, the actions and the portrait
       sit on paper just below. The band never gets taller than half the
       width (min(..., 50vw)), so the frame always shows the eggs' x 240 to
       1360, tall tablets included. On phones the scene is a band on its own and
       everything else stacks beneath it, portrait first. */
    <section id="home" className="relative w-full [--band-h:36svh] lg:[--band-h:clamp(360px,min(64svh,50vw),620px)]">
      <Scene className="absolute inset-x-0 top-0 h-[var(--band-h)]" />

      <div className="pointer-events-none relative mx-auto flex w-full max-w-page flex-col gap-10 px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-12 lg:px-8">
        <div className="pt-[calc(var(--band-h)+24px)] lg:order-2">
          <Portrait src={portrait} noteIndex={index} />
        </div>

        <div className="min-w-0 lg:order-1">
          <AudienceTabs audiences={tabs} skyClassName="lg:h-[var(--band-h)] lg:pt-24">
            <h1 className="mt-5 max-w-[12ch] font-display text-[clamp(40px,4.6vw,64px)] font-normal leading-[1.04] tracking-[-0.045em] text-ink [overflow-wrap:break-word]">
              {hero.headlinePrefix} <TypingWord words={WORDS} index={index} />
            </h1>
          </AudienceTabs>

          <div className="pointer-events-auto mt-8 lg:mt-10">
            <WorkedWith names={hero.workedWith} />
          </div>
        </div>
      </div>
    </section>
  )
}
