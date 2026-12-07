/* `npm run build`: every step in order, stopping at the first failure.

   A Node script rather than "a && b && c" in package.json, so the same
   command works wherever npm runs scripts: sh on Vercel, and PowerShell 5
   on Windows, which has no "&&".

     1. tsc -b                    type-check
     2. vite build                the site, into dist/
     3. vite build --ssr ...      the server renderer, into dist-ssr/
     4. scripts/prerender.mjs     every page as static HTML, and 404.html
     5. scripts/check-work.mjs    "/work" lists exactly what the home page does */

import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

/* tsc and vite are run as the Node scripts they are, not through npx and a
   shell: some Windows setups cannot start cmd.exe from Node at all. */
const TSC = 'node_modules/typescript/bin/tsc'
const VITE = 'node_modules/vite/bin/vite.js'

const STEPS = [
  [TSC, '-b'],
  [VITE, 'build'],
  [VITE, 'build', '--ssr', 'src/entry-server.tsx', '--outDir', 'dist-ssr'],
  ['scripts/prerender.mjs'],
  ['scripts/check-work.mjs'],
]

for (const args of STEPS) {
  const label = args.join(' ').replace(TSC, 'tsc').replace(VITE, 'vite')
  console.log(`\n> ${label}`)
  const result = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' })
  if (result.status !== 0) {
    const why = result.error?.message ?? `exit ${result.status ?? result.signal}`
    console.error(`\nbuild: "${label}" failed (${why})`)
    process.exit(result.status ?? 1)
  }
}
