import { rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/* Talent Forge's screens show a person's photo, names and an email, and
   are waiting for Usaid's approval. Until then only the dev server, or a
   local build with TF_MOCKUPS=1, puts them on the card; a normal build
   also removes the files (public/ is otherwise copied whole into dist).
   To publish: set APPROVED to true. */
const APPROVED = false

const HELD_BACK = [
  'mockups.webp', 'mockups-1200.webp', 'mockups-800.webp',
  'mockups-sketch.webp', 'mockups-sketch-1200.webp', 'mockups-sketch-800.webp',
  'dashboard.webp', 'profile.webp', 'getting-started.webp', 'README.md',
]

function holdBack(): Plugin {
  let outDir = 'dist'
  return {
    name: 'hold-back-unapproved-images',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      for (const file of HELD_BACK) rmSync(join(outDir, 'work/talent-forge', file), { force: true })
    },
  }
}

export default defineConfig(({ command, isPreview }) => {
  const mockups = APPROVED || process.env.TF_MOCKUPS === '1' || (command === 'serve' && !isPreview)
  return {
    plugins: [react(), tailwindcss(), ...(mockups ? [] : [holdBack()])],
    define: {
      // The footer's "Last updated": the day this build was made.
      __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
      __TF_MOCKUPS__: JSON.stringify(mockups),
    },
  }
})
