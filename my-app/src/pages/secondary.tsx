import { About } from './About'
import { CaseStudy } from './CaseStudy'
import { ShukarHai } from './ShukarHai'

/* About and the two case study pages that predate the case study template:
   one chunk, so the home and work pages never download them
   (lazySecondary.ts). */
export function Secondary({ path }: { path: string }) {
  if (path === '/about') return <About />
  if (path === '/work/shukar-hai') return <ShukarHai />
  return <CaseStudy slug={path.slice('/work/'.length)} />
}
