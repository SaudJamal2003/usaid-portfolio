import { existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/* What is not published stays out of a production build.

   INCLUDE_UNPUBLISHED (default false; always on for the dev server):
   the unpublished case studies (their route, their text, and every image
   and video of theirs but the home card's own picture). Production sets it
   in vercel.json: Dayframe and Oro then have pages at their own URLs
   (noindex, nofollow, no link, not in the sitemap), and their cards show
   their screens and videos. The rebuilt Shukar Hai is a draft beyond that:
   INCLUDE_UNPUBLISHED=all (or the dev server) is the only way it is built.

   Talent Forge's screens show a person's photo, names and an email, and
   are waiting for Usaid's approval: only the dev server, or a local build
   with TF_MOCKUPS=1, puts them on the card, and the files themselves are
   not in the repository (.gitignore). To publish: set APPROVED to true and
   commit the files. */
const APPROVED = false

const TALENT_FORGE_SCREENS = [
  'mockups.webp', 'mockups-1200.webp', 'mockups-800.webp',
  'mockups-sketch.webp', 'mockups-sketch-1200.webp', 'mockups-sketch-800.webp',
  'dashboard.webp', 'profile.webp', 'getting-started.webp', 'README.md',
  'card.webm', 'card.mp4',
]
/* The unpublished case studies: content/caseStudies/<file>.ts, also named in
   the glob exclusions of that folder's index.ts and registry.ts, and the
   folder of its images in public/work/. (The rebuilt Shukar Hai has its own
   folder: public/work/shukar-hai/ belongs to the live card.) */
const UNPUBLISHED = [
  { file: 'dayframe', folder: 'dayframe', draft: false },
  { file: 'oro-patient', folder: 'oro-patient', draft: false },
  { file: 'shukar-hai', folder: 'shukar-hai-new', draft: true },
]
/* Their cards are on the home page ("Coming soon"): the pictures stay. */
const CARD_PICTURE = /^(cover|sketch)(-800|-1200)?\.webp$/

/* public/ is copied whole into dist: take out what must not ship. */
function holdBack({ unpublished, drafts, mockups }: { unpublished: boolean; drafts: boolean; mockups: boolean }): Plugin {
  const included = (draft: boolean) => (draft ? drafts : unpublished)
  let outDir = 'dist'
  return {
    name: 'hold-back-unpublished-files',
    apply: 'build',
    // An unpublished page's module is empty, so none of it reaches a chunk.
    load(id) {
      if (UNPUBLISHED.some(({ file, draft }) => !included(draft) && id.endsWith(`/content/caseStudies/${file}.ts`))) return 'export default null'
    },
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      if (!mockups) for (const file of TALENT_FORGE_SCREENS) rmSync(join(outDir, 'work/talent-forge', file), { force: true })
      for (const { folder, draft } of UNPUBLISHED) {
        if (included(draft)) continue
        const dir = join(outDir, 'work', folder)
        if (!existsSync(dir)) continue
        for (const file of readdirSync(dir)) if (!CARD_PICTURE.test(file)) rmSync(join(dir, file), { force: true })
        if (!readdirSync(dir).length) rmSync(dir, { recursive: true })
      }
    },
  }
}

/* The resume, for the size the footer states; 0 while there is none. */
const RESUME = resolve(import.meta.dirname, 'public/resume/Usaid-Ahmed-Resume.pdf')

export default defineConfig(({ command, isPreview }) => {
  const dev = command === 'serve' && !isPreview
  const mockups = APPROVED || process.env.TF_MOCKUPS === '1' || dev
  const unpublished = /^(1|true|all)$/.test(process.env.INCLUDE_UNPUBLISHED ?? '') || dev
  const drafts = process.env.INCLUDE_UNPUBLISHED === 'all' || dev
  return {
    plugins: [react(), tailwindcss(), holdBack({ unpublished, drafts, mockups })],
    define: {
      // The footer's "Last updated": the day this build was made.
      __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
      __RESUME_BYTES__: JSON.stringify(existsSync(RESUME) ? statSync(RESUME).size : 0),
      __TF_MOCKUPS__: JSON.stringify(mockups),
      __INCLUDE_UNPUBLISHED__: JSON.stringify(unpublished),
      __INCLUDE_DRAFTS__: JSON.stringify(drafts),
    },
  }
})
