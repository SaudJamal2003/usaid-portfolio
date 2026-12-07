import { existsSync, readdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/* What is not published stays out of a production build.

   INCLUDE_UNPUBLISHED (default false; always on for the dev server):
   the unpublished case studies (their route, their text, and every image
   and video of theirs but the home card's own picture).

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
]
/* Dayframe's card is on the home page ("Coming soon"): its picture stays. */
const CARD_PICTURE = /^(cover|sketch)(-800|-1200)?\.webp$/

/* public/ is copied whole into dist: take out what must not ship. */
function holdBack({ unpublished, mockups }: { unpublished: boolean; mockups: boolean }): Plugin {
  let outDir = 'dist'
  return {
    name: 'hold-back-unpublished-files',
    apply: 'build',
    // An unpublished page's module is empty, so none of it reaches a chunk.
    load(id) {
      if (!unpublished && id.endsWith('/content/caseStudies/dayframe.ts')) return 'export default null'
    },
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      if (!mockups) for (const file of TALENT_FORGE_SCREENS) rmSync(join(outDir, 'work/talent-forge', file), { force: true })
      const dayframe = join(outDir, 'work/dayframe')
      if (!unpublished && existsSync(dayframe))
        for (const file of readdirSync(dayframe)) if (!CARD_PICTURE.test(file)) rmSync(join(dayframe, file), { force: true })
    },
  }
}

export default defineConfig(({ command, isPreview }) => {
  const dev = command === 'serve' && !isPreview
  const mockups = APPROVED || process.env.TF_MOCKUPS === '1' || dev
  const unpublished = /^(1|true)$/.test(process.env.INCLUDE_UNPUBLISHED ?? '') || dev
  return {
    plugins: [react(), tailwindcss(), holdBack({ unpublished, mockups })],
    define: {
      // The footer's "Last updated": the day this build was made.
      __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
      __TF_MOCKUPS__: JSON.stringify(mockups),
      __INCLUDE_UNPUBLISHED__: JSON.stringify(unpublished),
    },
  }
})
