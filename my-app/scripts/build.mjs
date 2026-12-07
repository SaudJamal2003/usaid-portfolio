/* `npm run build`: every step in order, stopping at the first failure.

   A Node script rather than "a && b && c" in package.json, so the same
   command works wherever npm runs scripts: sh on Vercel, and PowerShell 5
   on Windows, which has no "&&".

     1. tsc -b                    type-check
     2. vite build                the site, into dist/
     3. vite build --ssr ...      the server renderer, into dist-ssr/
     4. scripts/prerender.mjs     "/", "/about", "/work" and "/work/shukar-hai" as static HTML
     5. scripts/check-work.mjs    "/work" lists exactly what the home page does */

import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const STEPS = [
  ['tsc', ['-b']],
  ['vite', ['build']],
  ['vite', ['build', '--ssr', 'src/entry-server.tsx', '--outDir', 'dist-ssr']],
  ['node', ['scripts/prerender.mjs']],
  ['node', ['scripts/check-work.mjs']],
]

for (const [command, args] of STEPS) {
  console.log(`\n> ${command} ${args.join(' ')}`)
  // Local binaries (tsc, vite) come from node_modules/.bin through npx;
  // shell: true lets Windows find the .cmd shims.
  const bin = command === 'node' ? process.execPath : 'npx'
  const argv = command === 'node' ? args : ['--no-install', command, ...args]
  const result = spawnSync(bin, argv, { cwd: root, stdio: 'inherit', shell: command !== 'node' })
  if (result.status !== 0) {
    console.error(`\nbuild: "${command} ${args.join(' ')}" failed (exit ${result.status ?? result.signal})`)
    process.exit(result.status ?? 1)
  }
}
